import { wcagContrast } from 'culori'
import { describe, expect, it } from 'vitest'
import {
  backgroundFor,
  dominantColors,
  isChromatic,
  solidSuggestions,
  suggestPalettes,
  tooSimilar,
} from './palette'

describe('sugestão de cores', () => {
  it('acha a cor dominante e ignora transparente, preto e branco', () => {
    const px = (r: number, g: number, b: number, a = 255) => [r, g, b, a]
    const data = new Uint8ClampedArray([
      ...px(0, 102, 204),
      ...px(0, 102, 204),
      ...px(0, 102, 204),
      ...px(230, 120, 0),
      ...px(0, 0, 0),
      ...px(255, 255, 255),
      ...px(200, 0, 0, 0),
    ])
    const colors = dominantColors(data)
    expect(colors[0]).toBe('#0066CC')
    expect(colors).toHaveLength(2)
  })

  it('preto e cinza não contam como cor', () => {
    expect(isChromatic('#111111')).toBe(false)
    expect(isChromatic('#808080')).toBe(false)
    expect(isChromatic('#0066CC')).toBe(true)
  })

  it('monta 4 combinações que passam no contraste', () => {
    const list = suggestPalettes('#0066CC', '#111111')
    expect(list.map((s) => s.id)).toEqual(['monocromatica', 'analoga', 'complementar', 'triade'])
    for (const s of list) {
      expect(wcagContrast(s.primary, '#111111')).toBeGreaterThanOrEqual(3)
      expect(wcagContrast(s.secondary, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('o fundo acompanha a combinação, escuro o bastante para o texto claro', () => {
    const [s] = suggestPalettes('#0066CC', '#111111')
    const bg = backgroundFor(s)
    expect(bg).toHaveLength(4)
    for (const c of bg) expect(wcagContrast('#FFFFFF', c)).toBeGreaterThanOrEqual(4.5)
  })
})

describe('fundo sólido', () => {
  it('acusa fundo igual ou quase igual à cor da marca', () => {
    expect(tooSimilar('#5A5FA8', '#6066AE')).toBe(true)
    expect(tooSimilar('#1A1D33', '#6066AE')).toBe(false)
  })

  it('sugere fundos longe da principal e da secundária', () => {
    const list = solidSuggestions('#2E7D4F', '#6066AE')
    expect(list.length).toBeGreaterThanOrEqual(3)
    for (const c of list) {
      expect(tooSimilar(c, '#2E7D4F')).toBe(false)
      expect(wcagContrast('#FFFFFF', c)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
