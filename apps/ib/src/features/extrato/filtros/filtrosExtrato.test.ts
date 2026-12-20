import { describe, expect, it } from 'vitest'
import {
  erroDatas,
  filtrosDoServico,
  gravarFiltrosExtrato,
  lerFiltrosExtrato,
} from './filtrosExtrato'

const hoje = new Date(2026, 11, 12, 12)

describe('Filtros do extrato', () => {
  it('usa trinta dias corridos incluindo hoje quando não há período salvo', () => {
    const filtros = lerFiltrosExtrato(new URLSearchParams(), hoje)
    expect(filtros).toMatchObject({
      periodo: '30',
      de: '2026-11-13',
      ate: '2026-12-12',
      tipo: 'tudo',
    })
    expect(gravarFiltrosExtrato(filtros, hoje).size).toBe(0)
  })

  it('conserva datas, canais e valores de um link ao serializar', () => {
    const entrada = new URLSearchParams({
      de: '2026-12-01',
      ate: '2026-12-12',
      tipo: 'saidas',
      min: '10,80',
      max: '200',
      q: 'Água',
    })
    entrada.append('canal', 'Pix')
    entrada.append('canal', 'Convênio')
    const filtros = lerFiltrosExtrato(entrada, hoje)
    expect(lerFiltrosExtrato(gravarFiltrosExtrato(filtros, hoje), hoje)).toEqual(filtros)
    expect(filtrosDoServico('atlas', filtros)).toMatchObject({
      movimento: 'saidas',
      min: 10.8,
      max: 200,
      canais: ['Pix', 'Convênio'],
      q: 'Água',
      incluirFuturosAposFim: false,
    })
  })

  it('valida um ano de calendário e descarta datas e parâmetros inválidos', () => {
    expect(erroDatas({ de: '2024-02-29', ate: '2025-02-28' })).toBeUndefined()
    expect(erroDatas({ de: '2024-02-29', ate: '2025-03-01' })).toBeTruthy()
    const entrada = new URLSearchParams('de=2026-12-12&ate=2026-12-01&tipo=?&min=99&max=98&canal=?')
    expect(lerFiltrosExtrato(entrada, hoje)).toMatchObject({
      periodo: '30',
      tipo: 'tudo',
      canais: [],
      min: '99',
      max: '',
    })
  })
})
