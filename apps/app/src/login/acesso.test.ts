import { expect, it } from 'vitest'
import {
  mascararCpf,
  erroCpf,
  cpfDemo,
  erroSenha,
  senhaDemo,
  sortearPares,
  confere,
} from './acesso'

it('mascara o CPF progressivamente e confere os dois dígitos', () => {
  expect(mascararCpf('1234567')).toBe('123.456.7')
  expect(mascararCpf('a123456789099')).toBe(cpfDemo)
  expect(erroCpf(cpfDemo)).toBeUndefined()
  for (const valor of ['11111111111', '12345678919', '12345678908', '123'])
    expect(erroCpf(valor)).toContain('inválido')
  expect(erroCpf('52998224725')).toContain('não pertence')
})
it('exige oito números diferentes fora de sequência e confirmação igual', () => {
  for (const valor of ['12345678', '98765432', '48270533', '4827053', '4827053x'])
    expect(erroSenha(valor, valor)).toBeTruthy()
  expect(erroSenha(senhaDemo, '')).toContain('coincidem')
  expect(erroSenha(senhaDemo, senhaDemo)).toBeUndefined()
})
it('distribui cada dígito uma vez e valida cada posição', () => {
  const pares = sortearPares()
  expect(pares).toHaveLength(5)
  expect([...pares.join('')].sort().join('')).toBe('0123456789')
  const toques = [...senhaDemo].map((n) => pares.find((p) => p.includes(n)) ?? '')
  expect(confere(toques)).toBe(true)
  expect(confere(toques.slice(1))).toBe(false)
  expect(confere(Array(8).fill(pares[0]))).toBe(false)
})
