// Fica no IB, e não em @ib/tema, porque confere o cálculo das cores com as marcas prontas do app
// (presetBrands); o pacote não conhece o app.
import {
  AA_TEXT,
  brandCss,
  brandSchema,
  brandTokenNames,
  deriveTokens,
  wcagContrast,
} from '@ib/tema'
import { describe, expect, it } from 'vitest'
import { presetBrands } from '@ib/ui/theme/brands'

const sample = (primary: string) => brandSchema.parse({ name: 'Teste', colors: { primary } })

// Cores difíceis: muito claras, muito escuras, saturadas e cinzas.
const colors = [
  '#FFFFFF',
  '#000000',
  '#FFFF00',
  '#0000FF',
  '#FF0000',
  '#00FF00',
  '#808080',
  '#3CC8C1',
  '#F28C28',
  '#6D10D1',
  '#E0457B',
  '#102030',
]

describe('deriveTokens', () => {
  it('gera todas as variáveis nos dois temas', () => {
    for (const mode of ['dark', 'light'] as const) {
      const tokens = deriveTokens(presetBrands[0], mode)
      expect(Object.keys(tokens).sort()).toEqual([...brandTokenNames].sort())
    }
  })

  it('mantém a cor de destaque aprovada da Sinergia Soft no tema escuro', () => {
    expect(deriveTokens(presetBrands[0], 'dark')['brand-primary']).toBe('#3cc8c1')
  })

  it.each(colors)('a cor %s fica legível sobre o fundo nos dois temas', (primary) => {
    const brand = sample(primary)
    for (const mode of ['dark', 'light'] as const) {
      const t = deriveTokens(brand, mode)
      expect(wcagContrast(t['brand-primary'], t['bg-app'])).toBeGreaterThanOrEqual(AA_TEXT)
      expect(wcagContrast(t['brand-primary'], t['bg-app-end'])).toBeGreaterThanOrEqual(AA_TEXT)
      expect(wcagContrast(t['content-on-brand'], t['brand-fill'])).toBeGreaterThanOrEqual(AA_TEXT)
      expect(wcagContrast(t['content-on-action'], t['brand-action'])).toBeGreaterThanOrEqual(
        AA_TEXT,
      )
      expect(wcagContrast(t['content-on-action'], t['brand-gradient-to'])).toBeGreaterThanOrEqual(
        AA_TEXT,
      )
      expect(wcagContrast(t['content-muted'], t['bg-app-end'])).toBeGreaterThanOrEqual(AA_TEXT)
    }
  })

  it.each(['#F0F0F0', '#FFFF00', '#808080'])(
    'fundo escuro claro demais (%s) é escurecido e o texto continua legível',
    (base) => {
      const brand = brandSchema.parse({
        name: 'T',
        colors: { primary: '#3CC8C1', base, baseEnd: base },
      })
      const t = deriveTokens(brand, 'dark')
      expect(wcagContrast(t['content-primary'], t['bg-app'])).toBeGreaterThanOrEqual(AA_TEXT)
      expect(wcagContrast(t['brand-primary'], t['bg-app-end'])).toBeGreaterThanOrEqual(AA_TEXT)
      expect(wcagContrast(t['content-muted'], t['bg-app-end'])).toBeGreaterThanOrEqual(AA_TEXT)
    },
  )

  it('texto do tema claro tem contraste com o fundo claro', () => {
    const t = deriveTokens(presetBrands[1], 'light')
    expect(wcagContrast(t['content-primary'], t['bg-app'])).toBeGreaterThanOrEqual(AA_TEXT)
    expect(wcagContrast(t['content-secondary'], t['bg-app-end'])).toBeGreaterThanOrEqual(AA_TEXT)
  })

  it('brandCss traz os dois temas e a fonte da marca', () => {
    const css = brandCss(presetBrands[0])
    expect(css).toContain(":root[data-theme='light']")
    expect(css).toContain(":root[data-theme='light'] .ib-brand{")
    expect(css).toContain('--ib-brand-primary:#3cc8c1;')
    expect(css).toContain("--ib-font-brand:'Montserrat';")
  })
})
