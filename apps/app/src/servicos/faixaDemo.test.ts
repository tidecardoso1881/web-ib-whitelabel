import { AA_TEXT, brandSchema, deriveTokens, wcagContrast, type ThemeMode } from '@ib/tema'
import { expect, it } from 'vitest'

// A faixa (FaixaDemo.tsx) pinta o texto com `content-primary` sobre a superfície `inativo` de
// ui/tema.ts: `bg-surface` no Claro e `bg-app-end` no Escuro. A marca é a mesma de ui/tema.ts.
const marca = brandSchema.parse({
  name: 'Conta PJ',
  colors: { primary: '#181818', secondary: '#181818' },
})

it.each<ThemeMode>(['light', 'dark'])('o texto da faixa tem contraste AA no tema %s', (modo) => {
  const t = deriveTokens(marca, modo)
  const superficie = modo === 'dark' ? t['bg-app-end'] : t['bg-surface']
  expect(wcagContrast(t['content-primary'], superficie)).toBeGreaterThanOrEqual(AA_TEXT)
})
