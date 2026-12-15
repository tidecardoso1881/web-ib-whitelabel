import { describe, expect, it } from 'vitest'
import {
  calcularEncargos,
  gerarCodigoConvenio,
  gerarLinhaBoleto,
  lerCodigo,
  MENSAGEM_DV,
  vencimentoDarf,
} from './codigoPagamento'

describe('Leitura das linhas de pagamento', () => {
  const linha = gerarLinhaBoleto(1001, '42', '2026-12-30', 1234.56)

  it('H7.4-a lê o valor, o vencimento e o beneficiário de uma linha de 47 dígitos', () => {
    const lido = lerCodigo(linha)
    expect(lido).toMatchObject({ tipo: 'boleto', valor: 1234.56, vencimento: '2026-12-30' })
    expect(lido.beneficiario).toMatch(/Exemplo/)
    expect(lido.documento).toMatch(/^\d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$/)
  })

  it('H7.4-a aceita espaços e pontos da máscara', () => {
    const mascarada = linha.replace(
      /^(\d{5})(\d{5})(\d{5})(\d{6})(\d{5})(\d{6})(\d)(\d{14})$/,
      '$1.$2 $3.$4 $5.$6 $7 $8',
    )
    expect(lerCodigo(mascarada).linha).toBe(linha)
  })

  it('H7.4-b recusa dígito verificador errado e linha incompleta', () => {
    const errada = linha.slice(0, 46) + String((Number(linha[46]) + 1) % 10)
    expect(() => lerCodigo(errada)).toThrow(MENSAGEM_DV)
    const campo = linha.slice(0, 9) + String((Number(linha[9]) + 1) % 10) + linha.slice(10)
    expect(() => lerCodigo(campo)).toThrow(MENSAGEM_DV)
    expect(() => lerCodigo(linha.slice(0, 40))).toThrow(/faltam 7/)
    expect(() => lerCodigo(linha + '1')).toThrow(/a mais/)
  })

  it('H7.5-a lê o convênio de 48 dígitos e recusa dígito errado', () => {
    const codigo = gerarCodigoConvenio(3, '2026-12-28', 312.4, '556677')
    expect(codigo).toHaveLength(48)
    expect(lerCodigo(codigo)).toMatchObject({
      tipo: 'convenio',
      valor: 312.4,
      vencimento: '2026-12-28',
      beneficiario: 'Energia Exemplo S.A.',
      categoria: 'Energia',
    })
    const errado = codigo.slice(0, 47) + String((Number(codigo[47]) + 1) % 10)
    expect(() => lerCodigo(errado)).toThrow(/dígito verificador/)
    expect(() => lerCodigo(codigo.slice(0, 30))).toThrow(/faltam 18/)
  })

  it('juros e multa só depois do vencimento', () => {
    const hoje = new Date(2026, 11, 13, 12)
    expect(calcularEncargos(1000, '2026-12-20', hoje)).toEqual({
      diasAtraso: 0,
      multa: 0,
      juros: 0,
      total: 1000,
    })
    expect(calcularEncargos(1000, '2026-12-03', hoje)).toEqual({
      diasAtraso: 10,
      multa: 20,
      juros: 3.33,
      total: 1023.33,
    })
  })

  it('o vencimento do DARF é o dia 20 do mês seguinte ao período', () => {
    expect(vencimentoDarf('2026-11')).toBe('2026-12-20')
    expect(vencimentoDarf('2026-12')).toBe('2027-01-20')
  })
})
