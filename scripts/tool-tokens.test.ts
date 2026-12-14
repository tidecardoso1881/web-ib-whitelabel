import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { presetBrands } from '@ib/ui/theme/brands'
import { deriveTokens } from '@ib/tema'

// Cores fixas da ferramenta (.ib-tool em theme.css): têm de ser as da Sinergia Soft no
// tema escuro. Se a derivação de cores mudar, este teste avisa para atualizar o CSS.
describe('cores fixas da ferramenta (.ib-tool)', () => {
  it('são as da Sinergia Soft no tema escuro', () => {
    const css = readFileSync(new URL('../packages/ui/src/theme/theme.css', import.meta.url), 'utf8')
    const start = css.indexOf('.ib-tool {')
    const block = css.slice(start, css.indexOf('}', start))
    const sinergia = presetBrands.find((b) => b.id === 'sinergia-soft')!
    for (const [name, value] of Object.entries(deriveTokens(sinergia, 'dark'))) {
      expect(block, name).toContain(`--ib-${name}: ${value};`)
    }
  })
})
