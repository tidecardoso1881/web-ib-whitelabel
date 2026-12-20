import { expect, it } from 'vitest'
import {
  codigoCompleto,
  senhaTokenCompletos,
  senhaTokenCorretos,
  somenteDigitos,
  tamanhoCodigo,
} from './regras'

it('mantém só dígitos, até 6', () => {
  expect(tamanhoCodigo).toBe(6)
  expect(somenteDigitos('24 68-10')).toBe('246810')
  expect(somenteDigitos('abc12')).toBe('12')
  expect(somenteDigitos('1234567890')).toBe('123456')
})
it.each(['246810', '000000'])('aceita o código %s', (v) => expect(codigoCompleto(v)).toBe(true))
it.each(['', '12345', '1234567', '12345a', '12 456', '١٢٣٤٥٦'])('recusa o código "%s"', (v) =>
  expect(codigoCompleto(v)).toBe(false),
)
it('só completa com senha e token de 6 dígitos', () => {
  expect(senhaTokenCompletos('246810', '135790')).toBe(true)
  expect(senhaTokenCompletos('24681', '135790')).toBe(false)
  expect(senhaTokenCompletos('246810', '13579')).toBe(false)
  expect(senhaTokenCompletos('', '')).toBe(false)
})
it('confere senha e token de demonstração', () => {
  expect(senhaTokenCorretos('246810', '135790')).toBe(true)
  expect(senhaTokenCorretos('111111', '135790')).toBe(false)
  expect(senhaTokenCorretos('246810', '111111')).toBe(false)
  expect(senhaTokenCorretos('135790', '246810')).toBe(false)
  expect(senhaTokenCorretos('2468', '1357')).toBe(false)
})
