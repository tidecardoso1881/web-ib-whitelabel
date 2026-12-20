import { expect, it } from 'vitest'
import { valorMonetario } from './valor'

it('formata créditos e débitos em reais', () => {
  expect(valorMonetario(1234.5, false)).toBe('R$\u00a01.234,50')
  expect(valorMonetario(-1.01, false)).toBe('-R$\u00a01,01')
})
it('oculta inclusive sinal e quantidade de dígitos', () => {
  for (const valor of [0, -2, 123456.78]) expect(valorMonetario(valor, true)).toBe('R$ ••••••')
})
