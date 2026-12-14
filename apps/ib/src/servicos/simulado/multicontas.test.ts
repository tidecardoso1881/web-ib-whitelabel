import { describe, expect, it } from 'vitest'
import { demoUser } from '@/demo/usuarios'
import { consolidadoSchema } from '@ib/contratos/multicontas'
import { multicontasSimulado } from './multicontas'

const usuario = demoUser.id

describe('serviço simulado de multicontas', () => {
  it('H12.10-a soma o saldo e as contas e devolve uma linha por conta, com o CNPJ mascarado', async () => {
    const c = consolidadoSchema.parse(await multicontasSimulado.consolidado({ usuario }))
    expect(c.quantidadeContas).toBe(demoUser.contas.length)
    expect(c.contas.map((x) => x.id)).toEqual(demoUser.contas.map((x) => x.id))
    expect(c.saldoTotal).toBeCloseTo(
      c.contas.reduce((soma, x) => soma + x.saldo, 0),
      2,
    )
    expect(c.totalAgendado).toBeCloseTo(
      c.contas.reduce((soma, x) => soma + x.agendado, 0),
      2,
    )
    expect(c.quantidadeAgendada).toBe(c.contas.reduce((soma, x) => soma + x.agendadas, 0))
    for (const conta of c.contas) {
      expect(conta.cnpjMascarado).toMatch(/^\d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$/)
    }
  })

  it('H12.10-b os próximos 7 dias começam amanhã, em ordem, com entradas e saídas previstas', async () => {
    const { proximosDias } = await multicontasSimulado.consolidado({ usuario })
    expect(proximosDias).toHaveLength(7)
    const datas = proximosDias.map((d) => d.data)
    expect(datas).toEqual([...datas].sort())
    const amanha = new Date()
    amanha.setDate(amanha.getDate() + 1)
    const esperado = `${amanha.getFullYear()}-${String(amanha.getMonth() + 1).padStart(2, '0')}-${String(amanha.getDate()).padStart(2, '0')}`
    expect(datas[0]).toBe(esperado)
    expect(proximosDias.some((d) => d.entradas > 0)).toBe(true)
    expect(proximosDias.some((d) => d.saidas > 0)).toBe(true)
  })

  it('recusa usuário desconhecido e entrada inválida', async () => {
    await expect(
      multicontasSimulado.consolidado({ usuario: 'outra-pessoa' }),
    ).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
    await expect(multicontasSimulado.consolidado({ usuario: ' ' })).rejects.toMatchObject({
      codigo: 'validacao',
    })
  })
})
