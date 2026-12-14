import { describe, expect, it } from 'vitest'
import { configuracaoLimitesSchema, resultadoAumentoSchema } from '@ib/contratos/limites'
import { limitesSimulado } from './limites'

// Conta própria: o armazenamento de teste é compartilhado entre os arquivos do serviço.
const conta = 'atelie-verde'

describe('limites: horário do noturno, máximo do pacote e pedidos de aumento', () => {
  it('H12.1-d o início do noturno muda as faixas que a lista (e o card da Home) mostra', async () => {
    const antes = configuracaoLimitesSchema.parse(await limitesSimulado.configuracao({ conta }))
    expect(antes.inicioNoturno).toBe(19)
    expect((await limitesSimulado.listar({ conta })).horarios).toEqual([
      { rotulo: 'Diurno', faixa: '6h às 18h59' },
      { rotulo: 'Noturno', faixa: '19h às 5h59' },
    ])
    const depois = await limitesSimulado.definirInicioNoturno({ conta, inicio: 21 })
    expect(depois.inicioNoturno).toBe(21)
    const lista = await limitesSimulado.listar({ conta })
    expect(lista.periodo).toBe('6h às 20h59')
    expect(lista.horarios[1]).toEqual({ rotulo: 'Noturno', faixa: '21h às 5h59' })
    await expect(
      limitesSimulado.definirInicioNoturno({ conta, inicio: 18 as never }),
    ).rejects.toMatchObject({ codigo: 'validacao' })
  })

  it('H12.1-b até o máximo do pacote o limite muda na hora', async () => {
    const antes = (await limitesSimulado.listar({ conta })).tipos.Saque.pj
    const { maximos } = await limitesSimulado.configuracao({ conta })
    // Um valor entre o limite de hoje e o máximo do pacote.
    const novo = Math.round(((antes.total + maximos.Saque.pj) / 2) * 100) / 100
    expect(novo).toBeGreaterThan(antes.total)
    const r = resultadoAumentoSchema.parse(
      await limitesSimulado.solicitarAumento({ conta, tipo: 'Saque', pessoa: 'pj', valor: novo }),
    )
    expect(r.resultado).toBe('aplicado')
    expect(r.limite.total).toBe(novo)
    expect((await limitesSimulado.listar({ conta })).tipos.Saque.pj.total).toBe(novo)
  })

  it('H12.1-c acima do máximo vira pedido em análise e o limite não muda', async () => {
    const config = await limitesSimulado.configuracao({ conta })
    const maximo = config.maximos.Compras.pj
    const antes = (await limitesSimulado.listar({ conta })).tipos.Compras.pj
    const r = await limitesSimulado.solicitarAumento({
      conta,
      tipo: 'Compras',
      pessoa: 'pj',
      valor: maximo + 1_000,
    })
    expect(r.resultado).toBe('em-analise')
    expect(r.pedido).toMatchObject({ tipo: 'Compras', pessoa: 'pj', status: 'em-analise' })
    expect((await limitesSimulado.listar({ conta })).tipos.Compras.pj.total).toBe(antes.total)
    const depois = await limitesSimulado.configuracao({ conta })
    expect(depois.pedidos.filter((p) => p.tipo === 'Compras')).toHaveLength(1)
    // Um segundo pedido do mesmo tipo troca o primeiro.
    await limitesSimulado.solicitarAumento({
      conta,
      tipo: 'Compras',
      pessoa: 'pj',
      valor: maximo + 2_000,
    })
    const final = await limitesSimulado.configuracao({ conta })
    expect(final.pedidos.filter((p) => p.tipo === 'Compras')).toEqual([
      expect.objectContaining({ valor: maximo + 2_000 }),
    ])
  })

  it('rejeita conta desconhecida e valor negativo', async () => {
    await expect(limitesSimulado.configuracao({ conta: 'outra' })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
    await expect(
      limitesSimulado.solicitarAumento({ conta, tipo: 'Pix', pessoa: 'pj', valor: -5 }),
    ).rejects.toMatchObject({ codigo: 'validacao' })
  })
})
