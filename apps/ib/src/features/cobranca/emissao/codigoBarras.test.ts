import { describe, expect, it } from 'vitest'
import { desenharBarras } from './codigoBarras'

describe('Código de barras ITF do boleto', () => {
  it('intercala 22 pares e mantém margens e padrões de início e fim', () => {
    const desenho = desenharBarras('01'.repeat(22))
    expect(desenho.largura).toBe(425)
    expect(desenho.barras).toHaveLength(114)
    expect(desenho.barras.slice(0, 7)).toEqual([
      { x: 10, largura: 1 },
      { x: 12, largura: 1 },
      { x: 14, largura: 1 },
      { x: 18, largura: 1 },
      { x: 20, largura: 3 },
      { x: 24, largura: 3 },
      { x: 28, largura: 1 },
    ])
    expect(desenho.barras.slice(-2)).toEqual([
      { x: 410, largura: 3 },
      { x: 414, largura: 1 },
    ])
  })

  it('recusa entrada que não contém 44 dígitos', () => {
    expect(desenharBarras('0123')).toEqual({ barras: [], largura: 0 })
  })
})
