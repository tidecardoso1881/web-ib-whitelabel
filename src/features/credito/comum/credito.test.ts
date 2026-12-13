import { beforeEach, describe, expect, it } from 'vitest'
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
    const simulacao = await capitalDeGiro(atelie, 52_000)
    const contrato = await creditoSimulado.contratar({ conta: atelie, simulacaoId: simulacao.id })
    expect(contrato.status).toBe('aguardando-aprovacao')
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
    expect(await movimentos(atelie, contrato.id)).toHaveLength(7)
  })

  it('reserva o limite e exige as duas assinaturas em ordem após a aprovação', async () => {
    const antes = await creditoSimulado.listarOfertas({ conta: atlas })
    const simulacao = await capitalDeGiro(atlas, 55_000)
    const contrato = await creditoSimulado.contratar({ conta: atlas, simulacaoId: simulacao.id })
    expect(contrato.status).toBe('aguardando-aprovacao')
    expect(
      (await creditoSimulado.listarOfertas({ conta: atlas })).limiteTotalDisponivel,
    ).toBeCloseTo(antes.limiteTotalDisponivel - 55_000)
    expect(await movimentos(atlas, contrato.id)).toEqual([])
    const [pendencia] = await aprovacoesSimulado.aprovarEmLote({ conta: atlas, ids: [contrato.id] })
    expect(pendencia).toMatchObject({ tipo: 'Crédito', status: 'aprovada' })

    const pedido = { conta: atlas, contratoId: contrato.id }
    const outro = { ...pedido, simular: true }
    const lancamentoId = idLancamentoAprovacao(contrato.id)
    const aguardando = await creditoSimulado.obterContrato(pedido)
    expect(aguardando.status).toBe('aguardando-assinaturas')
    expect(aguardando.liberadoEm).toBeUndefined()
    expect(aguardando.assinantes).toEqual(contrato.assinantes)
    await expect(creditoSimulado.assinar(outro)).rejects.toMatchObject({ codigo: 'validacao' })

    const primeira = await creditoSimulado.assinar(pedido)
    expect(primeira.status).toBe('aguardando-assinaturas')
    expect(primeira.assinantes.map(({ assinouEm }) => assinouEm)).toEqual([
      expect.any(String),
      undefined,
    ])
    expect(await movimentos(atlas, contrato.id)).toEqual([
      expect.objectContaining({ id: lancamentoId, status: 'efetivado' }),
    ])

    const ativo = await creditoSimulado.assinar(outro)
    expect(ativo).toMatchObject({ status: 'ativo', lancamentoId })
    expect(ativo.assinantes.map(({ assinouEm }) => assinouEm)).toEqual([
      primeira.assinantes[0]?.assinouEm,
      ativo.liberadoEm,
    ])
    expect(ativo.liberadoEm).toEqual(expect.any(String))
    const itens = await movimentos(atlas, contrato.id)
    expect(itens.filter(({ status }) => status === 'efetivado')).toEqual([
      expect.objectContaining({ id: lancamentoId }),
    ])
    expect(itens.filter(({ status }) => status === 'futuro')).toHaveLength(6)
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
