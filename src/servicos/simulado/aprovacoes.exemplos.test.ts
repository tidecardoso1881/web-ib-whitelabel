import { describe, expect, it } from 'vitest'
import { saldoAtual } from '@/demo/lancamentos'
import { aprovacoesSimulado } from './aprovacoes'
import { creditoSimulado } from './credito'

describe('exemplos do serviço simulado de aprovações', () => {
  it.each(['atlas', 'nova-rota', 'atelie-verde'])(
    'gera cinco exemplos por vez com novos IDs e dentro do saldo de %s',
    async (conta) => {
      const saldo = saldoAtual(conta)
      const antes = await aprovacoesSimulado.listar({ conta, status: 'pendente' })
      const [primeira, segunda] = await Promise.all([
        aprovacoesSimulado.gerarExemplos({ conta }),
        aprovacoesSimulado.gerarExemplos({ conta }),
      ])

      for (const exemplos of [primeira, segunda]) {
        expect(exemplos.map(({ tipo }) => tipo)).toEqual([
          'Pix',
          'TED',
          'Boleto',
          'Lote',
          'Crédito',
        ])
        expect(
          exemplos.every(
            ({ criadaPor, exemplo, status, valor }) =>
              exemplo &&
              criadaPor === 'Rafael Monte das Avelãs' &&
              status === 'pendente' &&
              valor > 0,
          ),
        ).toBe(true)
        expect(exemplos.reduce((soma, { valor }) => soma + valor, 0)).toBeLessThanOrEqual(saldo)
        const lote = exemplos.find(({ tipo }) => tipo === 'Lote')
        expect(lote?.itens).toHaveLength(3)
        expect(lote?.itens?.reduce((soma, { valor }) => soma - Math.round(valor * 100), 0)).toBe(
          Math.round((lote?.valor ?? 0) * 100),
        )
      }
      expect(new Set([...primeira, ...segunda].map(({ id }) => id)).size).toBe(10)
      await expect(aprovacoesSimulado.listar({ conta, status: 'pendente' })).resolves.toMatchObject(
        {
          total: antes.total + 10,
        },
      )
      expect(saldoAtual(conta)).toBe(saldo)
    },
  )

  it('mantém a contratação de exemplo pendente de assinaturas após a aprovação', async () => {
    const conta = 'atelie-verde'
    const saldoAntes = saldoAtual(conta)
    const exemplos = await aprovacoesSimulado.gerarExemplos({ conta })
    const credito = exemplos.find(({ tipo }) => tipo === 'Crédito')
    if (!credito) throw new Error('Exemplo de crédito ausente.')
    await expect(
      creditoSimulado.obterContrato({ conta, contratoId: credito.id }),
    ).resolves.toMatchObject({
      status: 'aguardando-aprovacao',
    })
    await aprovacoesSimulado.aprovarEmLote({ conta, ids: [credito.id] })
    await expect(
      creditoSimulado.obterContrato({ conta, contratoId: credito.id }),
    ).resolves.toMatchObject({
      status: 'aguardando-assinaturas',
    })
    expect(saldoAtual(conta)).toBe(saldoAntes)
  })
})
