import { describe, expect, it } from 'vitest'
import type { BoletoDda } from '@/servicos/contratos/dda'
import { filtrarBoletosDda, podePagarDda, valorBoletosDda } from './dda'

const primeiro: BoletoDda = {
  id: 'primeiro',
  beneficiario: 'Gráfica Nuvem de Linho',
  vencimento: '2026-12-14',
  valor: 12.14,
  situacao: 'vence-hoje',
}

const segundo: BoletoDda = {
  id: 'segundo',
  beneficiario: 'Tecidos Campo Sereno',
  vencimento: '2026-12-15',
  valor: 20.09,
  situacao: 'a-vencer',
}

describe('DDA', () => {
  it('combina período inclusivo, situação e busca sem acentos', () => {
    const inicio = new Date(2026, 11, 14)
    const fim = new Date(2026, 11, 15)
    const boletos = [primeiro, segundo]
    expect(filtrarBoletosDda(boletos, { inicio, fim }, '')).toEqual(boletos)
    expect(filtrarBoletosDda(boletos, { inicio: fim }, '')).toEqual([segundo])
    expect(filtrarBoletosDda(boletos, { fim: inicio }, '')).toEqual([primeiro])
    expect(filtrarBoletosDda(boletos, { inicio, fim, situacao: 'a-vencer' }, 'tecidos')).toEqual([
      segundo,
    ])
    expect(
      filtrarBoletosDda(boletos, { inicio, fim, situacao: 'vence-hoje' }, ' GRAFICA '),
    ).toEqual([primeiro])
  })

  it('soma centavos e deixa pagos e pendentes fora da seleção', () => {
    expect(valorBoletosDda([primeiro, segundo])).toBe(32.23)
    expect(podePagarDda(primeiro)).toBe(true)
    expect(podePagarDda({ ...primeiro, situacao: 'pago' })).toBe(false)
    expect(podePagarDda({ ...primeiro, situacao: 'em-aprovacao' })).toBe(false)
  })
})
