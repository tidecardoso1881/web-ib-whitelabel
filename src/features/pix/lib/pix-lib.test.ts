import { describe, expect, it } from 'vitest'
import { buildBrCode, crc16, parseBrCode } from './brcode'
import { detectChaveTipo, formatChave, isValidChave, isValidCnpj, normalizeChave } from './chave'

describe('chave Pix', () => {
  it('reconhece cada tipo de chave pelo que foi digitado', () => {
    expect(detectChaveTipo('11.222.333/0001-81')).toBe('cnpj')
    expect(detectChaveTipo('123.456.789-09')).toBe('cpf')
    expect(detectChaveTipo('pix@empresa.com.br')).toBe('email')
    expect(detectChaveTipo('(11) 98765-4321')).toBe('celular')
    expect(detectChaveTipo('7d9f3c2a-41b8-4e0f-9a6d-2c5e8b1f0a37')).toBe('aleatoria')
    expect(detectChaveTipo('abc')).toBeNull()
  })

  it('confere dígitos do CNPJ e recusa sequências', () => {
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true)
    expect(isValidCnpj('11.222.333/0001-80')).toBe(false)
    expect(isValidCnpj('11.111.111/1111-11')).toBe(false)
  })

  it('formata e normaliza', () => {
    expect(formatChave('cnpj', '11222333000181')).toBe('11.222.333/0001-81')
    expect(formatChave('celular', '11987654321')).toBe('(11) 98765-4321')
    expect(normalizeChave('celular', '(11) 98765-4321')).toBe('+5511987654321')
    expect(normalizeChave('email', ' Pix@Empresa.com ')).toBe('pix@empresa.com')
    expect(isValidChave('email', 'sem-arroba')).toBe(false)
  })
})

describe('BR Code', () => {
  it('calcula o CRC16 do padrão (exemplo do manual: 123456789 = 29B1)', () => {
    expect(crc16('123456789')).toBe('29B1')
  })

  it('monta e lê o mesmo Pix, com valor e sem valor', () => {
    const code = buildBrCode({
      chave: '11222333000181',
      nome: 'Atlas Comércio de Alimentos Ltda',
      cidade: 'São Paulo',
      valor: 1234.5,
      txid: 'PED-123',
      descricao: 'Pedido 123',
    })
    expect(code.startsWith('000201')).toBe(true)
    const lido = parseBrCode(`  ${code}\n`)
    expect(lido).toEqual({
      chave: '11222333000181',
      nome: 'Atlas Comercio de Aliment',
      cidade: 'Sao Paulo',
      valor: 1234.5,
      txid: 'PED123',
      descricao: 'Pedido 123',
    })
    const semValor = parseBrCode(buildBrCode({ chave: 'a@b.co', nome: 'X', cidade: 'Y' }))
    expect(semValor?.valor).toBeNull()
    expect(semValor?.txid).toBe('***')
  })

  it('recusa código alterado ou que não é Pix', () => {
    const code = buildBrCode({ chave: 'a@b.co', nome: 'X', cidade: 'Y', valor: 10 })
    expect(parseBrCode(code.replace('10.00', '99.00'))).toBeNull()
    expect(parseBrCode('qualquer texto')).toBeNull()
  })
})
