import { describe, expect, it } from 'vitest'
import { diaIsoTed, erroDeAgendamento, horarioTed } from './dataTed'

describe('Calendário da TED', () => {
  it('aplica o corte às 17h de São Paulo e adia de sexta para segunda', () => {
    const antes = horarioTed(new Date('2026-12-11T19:59:00Z'))
    const corte = horarioTed(new Date('2026-12-11T20:00:00Z'))

    expect(antes.adiada).toBe(false)
    expect(corte.adiada).toBe(true)
    expect(diaIsoTed(corte.primeiraData)).toBe('2026-12-14')
  })

  it('adia no fim de semana e usa o dia de São Paulo', () => {
    const sabado = horarioTed(new Date('2026-12-12T14:00:00Z'))
    expect(sabado.adiada).toBe(true)
    expect(diaIsoTed(sabado.primeiraData)).toBe('2026-12-14')
    expect(diaIsoTed(horarioTed(new Date('2026-12-12T02:00:00Z')).hoje)).toBe('2026-12-11')
  })

  it('confere que a data agendada é futura e cai em dia útil', () => {
    const sexta = new Date(2026, 11, 11)
    expect(erroDeAgendamento(undefined, sexta)).toMatch(/informe/i)
    expect(erroDeAgendamento(sexta, sexta)).toMatch(/futura/i)
    expect(erroDeAgendamento(new Date(2026, 11, 12), sexta)).toMatch(/dia útil/i)
    expect(erroDeAgendamento(new Date(2026, 11, 14), sexta)).toBeUndefined()
  })
})
