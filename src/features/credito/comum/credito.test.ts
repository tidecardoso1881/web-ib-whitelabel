import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { idLancamentoAprovacao } from '@/servicos/contratos/aprovacoes'
import { configurarArmazenamentoSimulado } from '@/servicos/http'
import { aprovacoesSimulado } from '@/servicos/simulado/aprovacoes'
import { creditoSimulado } from '@/servicos/simulado/credito'
import { lancamentosSimulado } from '@/servicos/simulado/lancamentos'

const atlas = 'atlas'
const atelie = 'atelie-verde'
const dados = new Map<string, string>()
configurarArmazenamentoSimulado({
  get: (chave) => dados.get(chave) ?? null,
  set(chave, valor) {
    if (valor === null) dados.delete(chave)
    else dados.set(chave, valor)
  },
})

const capitalDeGiro = (conta: string, valor: number) =>
  creditoSimulado.simular({ conta, produto: 'capital-de-giro', valor, prazo: 6, carencia: 0 })

async function movimentos(conta: string, contratoId: string) {
  const { itens } = await lancamentosSimulado.listar({ conta, canal: 'Crédito', tamanho: 100 })
  return itens.filter((item) => item.origem?.id === contratoId)
}

beforeEach(() => dados.clear())
afterEach(() => vi.useRealTimers())

describe('Liberação do crédito simulado', () => {
  it('confirma uma vez, com uma entrada e as parcelas futuras para o assinante único', async () => {
    const simulacao = await capitalDeGiro(atelie, 12_000)
    const pedido = { conta: atelie, simulacaoId: simulacao.id }
    const [primeiro, segundo] = await Promise.all([
      creditoSimulado.contratar(pedido),
      creditoSimulado.contratar(pedido),
    ])
    expect(primeiro).toMatchObject({ status: 'ativo', valorLiquido: 11954.4 })
    expect(segundo).toEqual(primeiro)
    const itens = await movimentos(atelie, primeiro.id)
    expect(itens.filter(({ status }) => status === 'efetivado')).toEqual([
      expect.objectContaining({ id: primeiro.lancamentoId, valor: 11954.4 }),
    ])
    expect(itens.filter(({ status, valor }) => status === 'futuro' && valor < 0)).toHaveLength(6)
    expect(await creditoSimulado.listarContratos({ conta: atlas, status: 'ativos' })).toHaveLength(
      2,
    )
  })

  it('assina e libera na data da aprovação quando há um único representante', async () => {
    const saldoAntes = await lancamentosSimulado.saldo({ conta: atelie })
    const simulacao = await capitalDeGiro(atelie, 52_000)
    const contrato = await creditoSimulado.contratar({ conta: atelie, simulacaoId: simulacao.id })
    expect(contrato.status).toBe('aguardando-aprovacao')
    expect(await movimentos(atelie, contrato.id)).toEqual([])
    const [pendencia] = await aprovacoesSimulado.aprovarEmLote({
      conta: atelie,
      ids: [contrato.id],
    })
    expect(pendencia).toMatchObject({ tipo: 'Crédito', status: 'aprovada' })
    expect(pendencia?.decididaEm).toEqual(expect.any(String))

    const ativo = await creditoSimulado.obterContrato({ conta: atelie, contratoId: contrato.id })
    expect(ativo).toMatchObject({
      status: 'ativo',
      liberadoEm: pendencia?.decididaEm,
      lancamentoId: idLancamentoAprovacao(contrato.id),
      assinantes: [{ titular: true, assinouEm: pendencia?.decididaEm }],
    })
    await expect(
      aprovacoesSimulado.aprovarEmLote({ conta: atelie, ids: [contrato.id] }),
    ).resolves.toEqual([])
    const itens = await movimentos(atelie, contrato.id)
    expect(itens.filter(({ status }) => status === 'efetivado')).toEqual([
      expect.objectContaining({
        id: ativo.lancamentoId,
        data: pendencia?.decididaEm,
        valor: contrato.valorLiquido,
      }),
    ])
    expect(itens.filter(({ status }) => status === 'futuro')).toHaveLength(6)
    expect((await lancamentosSimulado.saldo({ conta: atelie })).saldo).toBeCloseTo(
      saldoAntes.saldo + contrato.valorLiquido,
      2,
    )
  })

  it.each([atlas, 'nova-rota'])('libera em %s só depois da última assinatura', async (conta) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-09T13:00:00Z'))
    const saldoAntes = await lancamentosSimulado.saldo({ conta })
    const antes = await creditoSimulado.listarOfertas({ conta })
    const simulacao = await capitalDeGiro(conta, 55_000)
    const contrato = await creditoSimulado.contratar({ conta, simulacaoId: simulacao.id })
    expect(contrato.status).toBe('aguardando-aprovacao')
    expect((await creditoSimulado.listarOfertas({ conta })).limiteTotalDisponivel).toBeCloseTo(
      antes.limiteTotalDisponivel - 55_000,
    )
    expect(await movimentos(conta, contrato.id)).toEqual([])
    const [pendencia] = await aprovacoesSimulado.aprovarEmLote({ conta, ids: [contrato.id] })
    expect(pendencia).toMatchObject({ tipo: 'Crédito', status: 'aprovada' })

    const pedido = { conta, contratoId: contrato.id }
    const outro = { ...pedido, simular: true }
    const lancamentoId = idLancamentoAprovacao(contrato.id)
    const aguardando = await creditoSimulado.obterContrato(pedido)
    expect(aguardando.status).toBe('aguardando-assinaturas')
    expect(aguardando.liberadoEm).toBeUndefined()
    expect(aguardando.lancamentoId).toBeUndefined()
    expect(aguardando.assinantes).toEqual(contrato.assinantes)
    expect(await movimentos(conta, contrato.id)).toEqual([])
    expect(await lancamentosSimulado.saldo({ conta })).toEqual(saldoAntes)
    await expect(creditoSimulado.assinar(outro)).rejects.toMatchObject({ codigo: 'validacao' })

    const primeira = await creditoSimulado.assinar(pedido)
    expect(primeira.status).toBe('aguardando-assinaturas')
    expect(primeira.assinantes.map(({ assinouEm }) => assinouEm)).toEqual([
      expect.any(String),
      undefined,
    ])
    expect(await movimentos(conta, contrato.id)).toEqual([])
    expect(await lancamentosSimulado.saldo({ conta })).toEqual(saldoAntes)

    const dataLiberacao = '2026-12-10T15:30:00.000Z'
    vi.setSystemTime(new Date(dataLiberacao))
    const ativo = await creditoSimulado.assinar(outro)
    expect(ativo).toMatchObject({ status: 'ativo', lancamentoId, liberadoEm: dataLiberacao })
    expect(ativo.assinantes.map(({ assinouEm }) => assinouEm)).toEqual([
      primeira.assinantes[0]?.assinouEm,
      ativo.liberadoEm,
    ])
    await expect(creditoSimulado.assinar(outro)).resolves.toEqual(ativo)
    const itens = await movimentos(conta, contrato.id)
    expect(itens.filter(({ status }) => status === 'efetivado')).toEqual([
      expect.objectContaining({
        id: lancamentoId,
        data: dataLiberacao,
        valor: contrato.valorLiquido,
      }),
    ])
    expect(itens.filter(({ status }) => status === 'futuro')).toHaveLength(6)
    expect((await lancamentosSimulado.saldo({ conta })).saldo).toBeCloseTo(
      saldoAntes.saldo + contrato.valorLiquido,
      2,
    )
  })

  it('mantém a ordem dos representantes e retenta a publicação sem criar outra entrada', async () => {
    const simulacao = await capitalDeGiro(atlas, 8_000)
    const contrato = await creditoSimulado.contratar({ conta: atlas, simulacaoId: simulacao.id })
    const pedido = { conta: atlas, contratoId: contrato.id }
    const outro = { ...pedido, simular: true }
    await expect(creditoSimulado.assinar(outro)).rejects.toMatchObject({ codigo: 'validacao' })
    expect((await creditoSimulado.assinar(pedido)).status).toBe('aguardando-assinaturas')
    dados.set('ib:servicos-falha', 'lancamentos')
    await expect(creditoSimulado.assinar(outro)).rejects.toMatchObject({ codigo: 'indisponivel' })
    dados.delete('ib:servicos-falha')
    expect((await creditoSimulado.assinar(outro)).status).toBe('ativo')
    expect(await movimentos(atlas, contrato.id)).toHaveLength(7)
  })
})
