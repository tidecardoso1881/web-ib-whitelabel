import { describe, expect, it } from 'vitest'
import { AA_TEXT, deriveTokens, wcagContrast } from './derive'
import { brandSchema } from './schema'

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
  '#B5B5B5',
  '#3CC8C1',
  '#F28C28',
  '#6D10D1',
  '#E0457B',
  '#102030',
]

/** Pinta "#rrggbbaa" por cima de "#rrggbb", como o CSS faz. */
function composite(front: string, back: string): string {
  const alpha = parseInt(front.slice(7, 9), 16) / 255
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  const mixed = [0, 1, 2].map((i) =>
    Math.round(channel(back, i) * (1 - alpha) + channel(front, i) * alpha),
  )
  return `#${mixed.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/** Os fundos lisos sobre os quais o texto aparece no tema claro. */
function fundosClaros(t: ReturnType<typeof deriveTokens>): string[] {
  return [t['bg-app'], t['bg-surface'], t['bg-surface-raised']]
}

describe('contraste das cores derivadas no tema claro', () => {
  it.each(colors)(
    'o texto na cor da marca (%s) tem contraste AA também sobre o fundo do hover do botão sem borda',
    (primary) => {
      const t = deriveTokens(sample(primary), 'light')
      for (const fundo of fundosClaros(t)) {
        const tingido = composite(t['brand-primary-subtle'], fundo)
        expect(wcagContrast(t['brand-primary'], tingido), `sobre ${fundo}`).toBeGreaterThanOrEqual(
          AA_TEXT,
        )
      }
    },
  )

  it.each(colors)(
    'o vermelho do texto de erro (marca %s) tem contraste AA sobre os fundos',
    (primary) => {
      const t = deriveTokens(sample(primary), 'light')
      for (const fundo of fundosClaros(t)) {
        expect(wcagContrast(t['content-danger'], fundo), `sobre ${fundo}`).toBeGreaterThanOrEqual(
          AA_TEXT,
        )
      }
    },
  )

  it('o tema escuro fica como estava: vermelho do Figma e destaque aprovado', () => {
    const t = deriveTokens(sample('#3CC8C1'), 'dark')
    expect(t['content-danger']).toBe('#f84b4b')
    expect(t['brand-primary']).toBe('#3cc8c1')
    expect(t['brand-primary-subtle']).toBe('#3cc8c126')
  })

  it('o vermelho do Figma só é escurecido onde não chega a AA (sobre branco)', () => {
    expect(wcagContrast('#f84b4b', '#ffffff')).toBeLessThan(AA_TEXT)
    expect(deriveTokens(sample('#3CC8C1'), 'light')['content-danger']).not.toBe('#f84b4b')
  })
})
