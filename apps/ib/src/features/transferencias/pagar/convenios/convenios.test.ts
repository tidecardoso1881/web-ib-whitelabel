import { describe, expect, it } from 'vitest'
import { gerarCodigoConvenio } from '../comum/codigoPagamento'
import { mascararConvenio, periodoIso, validarConvenio } from './codigos'

const codigo = gerarCodigoConvenio(3, '2026-12-30', 1126.4, '20261201')

describe('código do convênio', () => {
  it('agrupa em 4 blocos de 12 números', () => {
    expect(mascararConvenio(codigo)).toMatch(/^\d{12} \d{12} \d{12} \d{12}$/)
    expect(mascararConvenio(`${codigo}99`)).toBe(mascararConvenio(codigo))
  })

  it('aceita um código válido e explica o que está errado', () => {
    expect(validarConvenio(mascararConvenio(codigo))).toBeUndefined()
    expect(validarConvenio('')).toMatch(/48 números/)
    expect(validarConvenio(codigo.slice(0, 30))).toMatch(/faltam 18/)
    const errado = codigo.slice(0, 47) + ((Number(codigo[47]) + 1) % 10)
    expect(validarConvenio(errado)).toMatch(/dígito verificador/)
    expect(validarConvenio('12345')).toMatch(/começa com 8/)
  })
})

describe('período do DARF', () => {
  const hoje = new Date(2026, 11, 12)

  it('converte mm/aaaa em aaaa-mm', () => {
    expect(periodoIso('11/2026', hoje)).toBe('2026-11')
    expect(periodoIso('12/2026', hoje)).toBe('2026-12')
  })

  it('recusa mês inexistente, ano incompleto e período futuro', () => {
    expect(periodoIso('13/2026', hoje)).toBeUndefined()
    expect(periodoIso('00/2026', hoje)).toBeUndefined()
    expect(periodoIso('11/20', hoje)).toBeUndefined()
    expect(periodoIso('01/2027', hoje)).toBeUndefined()
  })
})
