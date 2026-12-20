import { expect, test } from 'vitest'
import { centavos, dividirArredondando, fracao, ratear, somar, subtrair } from './dinheiro.ts'
import { ErroCore } from './erro.ts'

test('centavos só aceita inteiro seguro', () => {
  expect(centavos(0)).toBe(0)
  expect(centavos(-5)).toBe(-5)
  for (const invalido of [10.5, Number.NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])
    expect(() => centavos(invalido)).toThrow(ErroCore)
})

test('T-04 · soma e subtração fora do intervalo seguro viram saldo_invalido', () => {
  expect(somar(9007199254740990, 1)).toBe(Number.MAX_SAFE_INTEGER)
  expect(() => somar(9007199254740990, 10)).toThrow(
    expect.objectContaining({ erro: 'saldo_invalido' }),
  )
  expect(() => subtrair(-9007199254740990, 10)).toThrow(
    expect.objectContaining({ erro: 'saldo_invalido', status: 422 }),
  )
})

test('T-05 · rateia R$ 100,00 em 3 distribuindo o resto a partir da primeira parte', () => {
  expect(ratear(10000, 3)).toEqual([3334, 3333, 3333])
  expect(ratear(10000, 3).reduce((a: number, b) => a + b, 0)).toBe(10000)
  expect(ratear(5, 3)).toEqual([2, 2, 1])
  expect(ratear(-5, 3)).toEqual([-2, -2, -1])
  expect(ratear(0, 4)).toEqual([0, 0, 0, 0])
  expect(() => ratear(10, 0)).toThrow(RangeError)
})

test('T-06 · arredonda uma vez, metade para o par (ABNT NBR 5891)', () => {
  expect(fracao(12345, 25, 1000)).toBe(309) // 308,625: o mais perto
  expect(fracao(25, 2, 100)).toBe(0) // 0,5 exato: par
  expect(fracao(75, 2, 100)).toBe(2) // 1,5 exato: par
  expect(fracao(125, 2, 100)).toBe(2) // 2,5 exato: par
  expect(fracao(-75, 2, 100)).toBe(-2)
  expect(dividirArredondando(7n, -2n)).toBe(-4n) // -3,5: par
})
