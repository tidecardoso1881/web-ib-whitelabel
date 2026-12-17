import { describe, expect, it } from 'vitest'
import { demoUser } from '@/demo/usuarios'
import { homeSimulado } from './home'
import { pixSimulado } from './pix'

describe('P28 · Painéis da conta', () => {
  it.each(demoUser.contas)(
    'valida os dados de $id e mantém a disponibilidade para devolução nos dois painéis',
    async ({ id: conta, cnpj }) => {
      const [pix, home] = await Promise.all([
        pixSimulado.painel({ conta }),
        homeSimulado.widgets({ conta }),
      ])
      expect(home.pix.cnpj).toBe(cnpj)
      expect(pix.chaves).toEqual(await pixSimulado.listarChaves({ conta }))
      for (const id of home.devolviveis) expect(pix.disponiveis[id]).toBeGreaterThan(0)
    },
  )
  it('atualiza a ação de devolver na Home quando o recebimento é devolvido por inteiro', async () => {
    const conta = demoUser.contas[0].id
    const pix = await pixSimulado.painel({ conta })
    const [recebido] = pix.recebidosHome
    const transacaoId = recebido.id
    expect((await homeSimulado.widgets({ conta })).devolviveis).toContain(transacaoId)
    await pixSimulado.devolver({ conta, transacaoId, valor: recebido.valor, motivo: 'Duplicidade' })
    expect((await pixSimulado.painel({ conta })).disponiveis[transacaoId]).toBe(0)
    expect((await homeSimulado.widgets({ conta })).devolviveis).not.toContain(transacaoId)
  })
})
