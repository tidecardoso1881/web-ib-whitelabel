import { describe, expect, it } from 'vitest'
import { backgroundColors, backgroundCss, stopCount } from './background'
import { brandSchema } from './schema'

const theme = { start: '#111111', end: '#2B2B2B' }
const brand = (background: object) =>
  brandSchema.parse({ name: 'Teste', colors: { primary: '#C0392B' }, background })

describe('fundo', () => {
  it('cor sólida usa uma cor; degradê usa duas; malha usa quatro', () => {
    expect(stopCount(brand({ style: 'solid' }))).toBe(1)
    expect(stopCount(brand({ style: 'gradient', gradient: 'linear' }))).toBe(2)
    expect(stopCount(brand({ style: 'gradient', gradient: 'mesh' }))).toBe(4)
  })

  it('sem cores escolhidas, usa as do tema', () => {
    expect(backgroundColors(brand({ style: 'gradient' }), theme)).toEqual(['#111111', '#2B2B2B'])
  })

  it('cores escolhidas ganham das do tema', () => {
    const b = brand({ style: 'gradient', colors: ['#FF0000', '#00FF00'] })
    expect(backgroundColors(b, theme)).toEqual(['#FF0000', '#00FF00'])
  })

  it('monta o CSS de cada tipo', () => {
    const c = ['#000000', '#FFFFFF', '#FF0000', '#0000FF']
    expect(backgroundCss('solid', 0, c)).toBe('#000000')
    expect(backgroundCss('linear', 45, c)).toMatch(
      /^linear-gradient\(45deg, #000000 0%, .+, #FFFFFF 100%\)$/,
    )
    // Alças muito perto: abre até a distância mínima, em volta do meio.
    expect(backgroundCss('linear', 90, c, [40, 45])).toContain('#000000 32.5%')
    expect(backgroundCss('linear', 90, c, [40, 45])).toContain('#FFFFFF 52.5%')
    expect(backgroundCss('radial', 0, c)).toContain('radial-gradient(circle')
    expect(backgroundCss('conic', 90, c)).toContain('conic-gradient(from 90deg')
    expect(backgroundCss('diamond', 0, c).match(/linear-gradient/g)).toHaveLength(4)
    expect(backgroundCss('mesh', 0, c).match(/radial-gradient/g)).toHaveLength(4)
    expect(backgroundCss('repeating', 30, c)).toContain('repeating-linear-gradient(30deg')
  })

  it('marca antiga sem tipo de degradê continua válida', () => {
    const b = brand({ style: 'gradient' })
    expect(b.background.gradient).toBe('linear')
    expect(b.background.angle).toBe(135)
  })
})
