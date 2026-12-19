import { expect, test } from 'vitest'
import { centavos } from './admin'

test('converte valores brasileiros sem arredondar frações de centavo', () => {
  expect(centavos('1.234,56')).toBe(123456)
  expect(centavos('0,29')).toBe(29)
  expect(centavos('12,5')).toBe(1250)
  expect(centavos('20')).toBe(2000)
  for (const invalido of ['', '0', '-1', '1.23', '0,005', '9007199254740992'])
    expect(centavos(invalido)).toBe(0)
})
