import { beforeEach, describe, expect, it } from 'vitest'
import { cartaoSchema, compraSchema, listaCartoesSchema } from '@ib/contratos/cartoes'
import type { Armazenamento } from '../http'
import { comprasIniciais, criarCartoesSimulado } from './cartoes'

const conta = 'atlas'

function memoria(): Armazenamento {
  const mapa = new Map<string, string>()
  return {
    get: (chave) => mapa.get(chave) ?? null,
    set: (chave, valor) => (valor === null ? mapa.delete(chave) : mapa.set(chave, valor)),
  }
}

let servico = criarCartoesSimulado(memoria())
beforeEach(() => {
  servico = criarCartoesSimulado(memoria())
})

describe('serviço simulado de cartões', () => {
  it('H10.1-a devolve o resumo e os 6 cartões, com o gasto do mês somado das compras', async () => {
    const { resumo, cartoes } = listaCartoesSchema.parse(await servico.listar({ conta }))
    expect(cartoes).toHaveLength(6)
    expect(cartoes.map((c) => c.situacao)).toEqual(
      expect.arrayContaining(['ativo', 'bloqueado', 'a-caminho']),
    )
    const usado = Math.round(cartoes.reduce((s, c) => s + c.gastoMes, 0) * 100) / 100
    expect(resumo.usado).toBe(usado)
    expect(resumo.disponivel).toBe(resumo.limiteTotal - usado)
    expect(resumo.fatura.vencimento).toMatch(/^\d{4}-\d{2}-10$/)
    expect(cartoes.every((c) => /^\d{4}$/.test(c.final))).toBe(true)
  })

  it('H10.1-b busca o portador sem acento e filtra por situação', async () => {
    const achados = (await servico.listar({ conta, busca: 'MARINA' })).cartoes
    expect(achados.map((c) => c.portador)).toEqual(['Marina Duarte'])
    const bloqueados = (await servico.listar({ conta, situacao: 'bloqueado' })).cartoes
    expect(bloqueados.every((c) => c.situacao === 'bloqueado')).toBe(true)
    expect(bloqueados.length).toBeGreaterThan(0)
  })

  it('H10.1-c o cartão a caminho tem uma etapa da entrega', async () => {
    const aCaminho = (await servico.listar({ conta, situacao: 'a-caminho' })).cartoes[0]
    expect(aCaminho.etapa).toBe('enviado')
  })

  it('H10.2 lista as compras do mês atual e do anterior, mais recentes primeiro, e filtra por categoria', async () => {
    const atual = (await servico.compras({ conta, id: 'cartao-1', periodo: 'atual' })).map((c) =>
      compraSchema.parse(c),
    )
    const mes = new Date().toISOString().slice(0, 7)
    expect(atual.length).toBeGreaterThan(0)
    expect(atual.every((c) => c.data.slice(0, 7) === mes || c.data.slice(0, 7) <= mes)).toBe(true)
    const datas = atual.map((c) => c.data)
    expect(datas).toEqual([...datas].sort().reverse())
    const anterior = await servico.compras({ conta, id: 'cartao-1', periodo: 'anterior' })
    expect(anterior.length).toBeGreaterThan(0)
    const categoria = anterior[0].categoria
    const filtradas = await servico.compras({
      conta,
      id: 'cartao-1',
      periodo: 'anterior',
      categoria,
    })
    expect(filtradas.every((c) => c.categoria === categoria)).toBe(true)
    expect(await servico.compras({ conta, id: 'cartao-5' })).toEqual([])
  })

  it('as compras de cada cartão ficam no mês certo e nunca no futuro', () => {
    const agora = new Date(2026, 11, 3)
    for (const compra of comprasIniciais(agora)) {
      expect(compra.data <= '2026-12-03').toBe(true)
    }
  })

  it('H10.3 bloqueia e desbloqueia; só ativo bloqueia e só bloqueado desbloqueia', async () => {
    expect((await servico.bloquear({ conta, id: 'cartao-1', bloquear: true })).situacao).toBe(
      'bloqueado',
    )
    expect(cartaoSchema.parse(await servico.obter({ conta, id: 'cartao-1' })).situacao).toBe(
      'bloqueado',
    )
    await expect(servico.bloquear({ conta, id: 'cartao-1', bloquear: true })).rejects.toMatchObject(
      {
        codigo: 'validacao',
      },
    )
    expect((await servico.bloquear({ conta, id: 'cartao-1', bloquear: false })).situacao).toBe(
      'ativo',
    )
    await expect(servico.bloquear({ conta, id: 'cartao-5', bloquear: true })).rejects.toMatchObject(
      {
        codigo: 'validacao',
      },
    )
  })

  it('H10.4 cancela com motivo e pede a segunda via, que volta "A caminho"', async () => {
    const cancelado = await servico.cancelar({ conta, id: 'cartao-2', motivo: 'roubo' })
    expect(cancelado).toMatchObject({ situacao: 'cancelado', motivoCancelamento: 'roubo' })
    await expect(
      servico.cancelar({ conta, id: 'cartao-2', motivo: 'perda' }),
    ).rejects.toMatchObject({
      codigo: 'validacao',
    })
    const novo = await servico.pedirSegundaVia({ conta, id: 'cartao-2' })
    expect(novo).toMatchObject({ situacao: 'a-caminho', etapa: 'pedido' })
    expect(novo.final).not.toBe(cancelado.final)
    await expect(servico.pedirSegundaVia({ conta, id: 'cartao-1' })).rejects.toMatchObject({
      codigo: 'validacao',
    })
  })

  it('H10.5 ajusta o limite, mas a soma não passa do total da empresa nem fica abaixo do gasto', async () => {
    const ok = await servico.ajustarLimite({ conta, id: 'cartao-3', limite: 30_000 })
    expect(ok.limite).toBe(30_000)
    await expect(
      servico.ajustarLimite({ conta, id: 'cartao-3', limite: 500_000 }),
    ).rejects.toMatchObject({
      codigo: 'limite',
      mensagem: expect.stringContaining('limite total da empresa'),
    })
    await expect(servico.ajustarLimite({ conta, id: 'cartao-3', limite: 1 })).rejects.toMatchObject(
      {
        codigo: 'limite',
        mensagem: expect.stringContaining('já gastou'),
      },
    )
    await servico.cancelar({ conta, id: 'cartao-4', motivo: 'outro' })
    await expect(
      servico.ajustarLimite({ conta, id: 'cartao-4', limite: 1000 }),
    ).rejects.toMatchObject({
      codigo: 'validacao',
    })
  })

  it('rejeita cartão ou conta que não existem e entradas inválidas', async () => {
    await expect(servico.obter({ conta, id: 'cartao-99' })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
    await expect(servico.listar({ conta: 'outra' })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
    await expect(servico.listar({ conta: ' ' })).rejects.toMatchObject({ codigo: 'validacao' })
  })

  it('H10.4 a segunda via revalida o limite total: se o limite antigo não cabe mais, recusa e o cartão continua cancelado', async () => {
    // O cartão 2 (R$ 40.000,00) sai da soma ao ser cancelado; os outros ainda cabem em R$ 250.000,00.
    await servico.cancelar({ conta, id: 'cartao-2', motivo: 'perda' })
    // Outro cartão ocupa o espaço que sobrou: 160.000 + 25.000 + 20.000 + 30.000 + 15.000 = 250.000.
    await servico.ajustarLimite({ conta, id: 'cartao-1', limite: 160_000 })
    await expect(servico.pedirSegundaVia({ conta, id: 'cartao-2' })).rejects.toMatchObject({
      codigo: 'limite',
      mensagem: expect.stringContaining('Não dá para pedir a segunda via'),
    })
    expect((await servico.obter({ conta, id: 'cartao-2' })).situacao).toBe('cancelado')
    // Liberando espaço, a segunda via passa e o limite antigo volta como estava.
    await servico.ajustarLimite({ conta, id: 'cartao-1', limite: 100_000 })
    const novo = await servico.pedirSegundaVia({ conta, id: 'cartao-2' })
    expect(novo).toMatchObject({ situacao: 'a-caminho', limite: 40_000 })
  })
})
