import { describe, expect, it } from 'vitest'
import { anteciparParcelas, calcularCredito, formatarTaxa } from './calculoCredito'

const data = new Date(2026, 0, 31, 12)

describe('Cálculo Price de crédito', () => {
  it('calcula a prestação e quita o saldo no último mês com ajuste de centavos', () => {
    const resultado = calcularCredito({
      valor: 10_000,
      prazo: 12,
      carencia: 0,
      taxaMensal: 0.01,
      data,
    })
    expect(resultado).toMatchObject({
      parcela: 888.49,
      total: 10661.86,
      iof: 38,
      primeiroVencimento: '2026-02-28',
    })
    expect(resultado.parcelas[0]).toMatchObject({ juros: 100, amortizacao: 788.49, saldo: 9211.51 })
    expect(resultado.parcelas.at(-1)?.saldo).toBe(0)
    expect(resultado.taxaAnual).toBeCloseTo(0.126825, 6)
    expect(resultado.cetAnual).toBeGreaterThan(resultado.taxaAnual)
  })

  it('capitaliza a carência e desloca as datas sem mudar a quantidade de parcelas', () => {
    const resultado = calcularCredito({
      valor: 10_000,
      prazo: 12,
      carencia: 60,
      taxaMensal: 0.01,
      data,
    })
    expect(resultado.parcela).toBe(906.35)
    expect(resultado.primeiroVencimento).toBe('2026-04-30')
    expect(resultado.parcelas).toHaveLength(12)
  })

  it('divide o principal sem juros e ajusta somente o saldo da última parcela', () => {
    const resultado = calcularCredito({ valor: 1_000, prazo: 3, carencia: 0, taxaMensal: 0, data })
    expect(resultado.parcelas.map(({ valor }) => valor)).toEqual([333.33, 333.33, 333.34])
    expect(resultado.total).toBe(1_000)
  })

  it('desconta pagamentos futuros a valor presente e formata a taxa percentual', () => {
    const { parcelas } = calcularCredito({
      valor: 10_000,
      prazo: 12,
      carencia: 0,
      taxaMensal: 0.01,
      data,
    })
    expect(anteciparParcelas(parcelas, 0.01, data)).toEqual({
      total: 10661.86,
      valorPresente: 10000.01,
      desconto: 661.85,
    })
    expect(formatarTaxa(0.0169, 'a.m.')).toBe('1,69% a.m.')
  })

  it('antecipar logo após liberar com carência não passa do valor contratado (desconta pelo vencimento)', () => {
    const taxaMensal = 0.0169
    for (const carencia of [30, 60] as const) {
      const { parcelas } = calcularCredito({ valor: 10_000, prazo: 6, carencia, taxaMensal, data })
      const { valorPresente, total } = anteciparParcelas(parcelas, taxaMensal, data)
      // O valor presente na data da liberação volta ao principal (a diferença é só de centavos).
      expect(Math.abs(valorPresente - 10_000)).toBeLessThan(1)
      expect(valorPresente).toBeLessThan(total)
    }
  })

  it('antecipar mais tarde desconta menos, e parcela vencida não leva desconto', () => {
    const taxaMensal = 0.01
    const { parcelas } = calcularCredito({ valor: 10_000, prazo: 6, carencia: 0, taxaMensal, data })
    const cedo = anteciparParcelas(parcelas, taxaMensal, data)
    const tarde = anteciparParcelas(parcelas, taxaMensal, new Date(2026, 3, 15, 12))
    expect(tarde.desconto).toBeLessThan(cedo.desconto)
    const depoisDeTudo = anteciparParcelas(parcelas, taxaMensal, new Date(2027, 5, 1, 12))
    expect(depoisDeTudo.desconto).toBe(0)
  })
})
