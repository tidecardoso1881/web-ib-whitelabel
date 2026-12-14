import { describe, expect, it } from 'vitest'
import { isValidCpf, maskCpf } from './cpf.ts'

describe('CPF', () => {
  it('aceita CPF válido com ou sem máscara', () => {
    expect(isValidCpf('123.456.789-09')).toBe(true)
    expect(isValidCpf('12345678909')).toBe(true)
  })
  it('recusa dígito errado, tamanho errado e sequência repetida', () => {
    expect(isValidCpf('123.456.789-00')).toBe(false)
    expect(isValidCpf('1234567890')).toBe(false)
    expect(isValidCpf('111.111.111-11')).toBe(false)
  })
  it('aplica a máscara enquanto digita', () => {
    expect(maskCpf('123')).toBe('123')
    expect(maskCpf('1234')).toBe('123.4')
    expect(maskCpf('1234567')).toBe('123.456.7')
    expect(maskCpf('12345678909')).toBe('123.456.789-09')
    expect(maskCpf('123456789091234')).toBe('123.456.789-09')
  })
})
