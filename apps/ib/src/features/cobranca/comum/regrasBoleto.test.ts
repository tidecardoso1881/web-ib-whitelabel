import { describe, expect, it } from 'vitest'
import { formatarLinhaDigitavel, gerarCodigoBoleto } from './linhaDigitavel'
import { calcularValorBoleto, documentoPagadorValido, vencimentosMensais } from './regrasBoleto'

describe('Regras da cobrança', () => {
  it('valida os dígitos de CPF e CNPJ e recusa caracteres extras', () => {
    expect(documentoPagadorValido('123.456.789-09')).toBe(true)
    expect(documentoPagadorValido('11.222.333/0001-81')).toBe(true)
    expect(documentoPagadorValido('11.222.333/0001-80')).toBe(false)
    expect(documentoPagadorValido('X123.456.789-09')).toBe(false)
  })

  it('preserva o dia original dos vencimentos ao ajustar fins de semana e meses curtos', () => {
    expect(vencimentosMensais('2026-01-30', 4)).toEqual([
      '2026-01-30',
      '2026-03-02',
      '2026-03-30',
      '2026-04-30',
    ])
  })

  it('arredonda juros proporcionais, multa e desconto em centavos', () => {
    const encargos = { juros: 1, multa: 2, desconto: 5, descontoAte: '2026-12-10' }
    expect(calcularValorBoleto(250.55, '2026-12-11', encargos, '2026-12-21')).toBe(256.4)
    expect(calcularValorBoleto(250.55, '2026-12-11', encargos, '2026-12-10')).toBe(238.02)
    expect(calcularValorBoleto(250.55, '2026-12-11', encargos, '2026-12-11')).toBe(250.55)
  })

  it('produz o código de 44 posições e a linha de 47 com os DVs calculados', () => {
    const { codigoBarras, linhaDigitavel } = gerarCodigoBoleto(
      1,
      '0000000001',
      '2025-02-22',
      123.45,
    )
    expect(codigoBarras).toMatch(/^9999\d10000000012345\d{25}$/)
    expect(linhaDigitavel).toMatch(/^\d{47}$/)
    const formato = formatarLinhaDigitavel(linhaDigitavel)
    expect(formato).toMatch(/^\d{5}\.\d{5} \d{5}\.\d{6} \d{5}\.\d{6} \d \d{14}$/)
    expect(linhaDigitavel.slice(0, 9)).toBe(codigoBarras.slice(0, 4) + codigoBarras.slice(19, 24))
    expect(linhaDigitavel.slice(32)).toBe(codigoBarras[4] + codigoBarras.slice(5, 19))
    for (const campo of [
      linhaDigitavel.slice(0, 10),
      linhaDigitavel.slice(10, 21),
      linhaDigitavel.slice(21, 32),
    ]) {
      const soma = [...campo].reverse().reduce((total, digito, i) => {
        const produto = Number(digito) * ((i % 2) + 1)
        return total + Math.trunc(produto / 10) + (produto % 10)
      }, 0)
      expect(soma % 10).toBe(0)
    }
    const semDv = codigoBarras.slice(0, 4) + codigoBarras.slice(5)
    const soma = [...semDv]
      .reverse()
      .reduce((total, digito, i) => total + Number(digito) * (2 + (i % 8)), 0)
    const complemento = 11 - (soma % 11)
    expect(Number(codigoBarras[4])).toBe(complemento > 9 ? 1 : complemento)
  })
})
