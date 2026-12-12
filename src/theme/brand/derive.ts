import { clampChroma, converter, formatHex, wcagContrast, type Oklch } from 'culori'
import { backgroundColors } from './background'
import type { BrandConfig, ThemeMode } from './schema'

const toOklch = converter('oklch')

/** Nomes das variáveis de marca (viram --ib-<nome>). */
export const brandTokenNames = [
  'bg-app',
  'bg-app-end',
  'bg-surface',
  'bg-surface-raised',
  'bg-overlay',
  'bg-light',
  'bg-light-subtle',
  'content-primary',
  'content-secondary',
  'content-muted',
  'content-on-light',
  'content-on-light-secondary',
  'content-on-brand',
  'content-on-action',
  'brand-primary',
  'brand-fill',
  'brand-primary-hover',
  'brand-primary-soft',
  'brand-primary-subtle',
  'brand-secondary',
  'brand-strong',
  'brand-gradient-from',
  'brand-gradient-to',
  'brand-action',
  'line-subtle',
  'line-focus',
  'line-light',
] as const

export type BrandTokenName = (typeof brandTokenNames)[number]
export type BrandTokens = Record<BrandTokenName, string>

/** Contraste mínimo WCAG AA para texto normal. */
export const AA_TEXT = 4.5

const WHITE = '#ffffff'

function oklch(l: number, c: number, h: number): Oklch {
  return { mode: 'oklch', l, c, h }
}

function hex(color: Oklch): string {
  return formatHex(clampChroma(color, 'oklch'))
}

function parse(color: string): Oklch {
  const c = toOklch(color)
  if (!c) throw new Error(`Cor inválida: ${color}`)
  return { mode: 'oklch', l: c.l, c: c.c, h: c.h ?? 0 }
}

function minContrast(color: string, backgrounds: string[]): number {
  return Math.min(...backgrounds.map((bg) => wcagContrast(color, bg)))
}

/**
 * Ajusta a luminosidade da cor até ela ter o contraste pedido contra todos os fundos.
 * "up" clareia (para fundos escuros), "down" escurece (para fundos claros).
 */
export function ensureContrast(
  color: string,
  backgrounds: string[],
  target: number,
  direction: 'up' | 'down',
): string {
  const base = parse(color)
  let l = base.l
  let out = hex(base)
  for (let i = 0; i < 100 && minContrast(out, backgrounds) < target; i++) {
    l = direction === 'up' ? Math.min(1, l + 0.01) : Math.max(0, l - 0.01)
    out = hex({ ...base, l })
  }
  return out
}

/**
 * Escolhe o texto mais legível sobre a cor: branco ou o escuro da marca.
 * Em cores médias, onde nenhum dos dois chega a 4,5:1, usa preto (sempre chega).
 */
function readableOn(color: string, dark: string): string {
  const white = wcagContrast(WHITE, color)
  const ink = wcagContrast(dark, color)
  if (Math.max(white, ink) >= AA_TEXT) return white >= ink ? WHITE : dark
  return white >= wcagContrast('#000000', color) ? WHITE : '#000000'
}

function withAlpha(hexColor: string, alpha: number): string {
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hexColor}${a}`
}

function shift(color: string, dl: number, chromaFactor = 1): string {
  const c = parse(color)
  return hex({ ...c, l: Math.min(0.98, Math.max(0.05, c.l + dl)), c: c.c * chromaFactor })
}

/** Limita a luminosidade de um fundo do tema escuro, para o texto branco continuar legível. */
function darkEnough(color: string, maxL = 0.34): string {
  const c = parse(color)
  return c.l <= maxL ? hex(c) : hex({ ...c, l: maxL })
}

/** Texto mais legível sobre as cores do fundo: claro (branco) ou escuro (tinta da marca). */
export function autoTextTone(backgrounds: string[], ink: string): 'light' | 'dark' {
  return minContrast(WHITE, backgrounds) >= minContrast(ink, backgrounds) ? 'light' : 'dark'
}

/** Contraste do texto claro e do escuro sobre o fundo atual (o pior ponto do fundo). */
export function textContrast(brand: BrandConfig): { light: number; dark: number } {
  const p = parse(brand.colors.primary)
  const h = p.h ?? 0
  const tint = p.c < 0.02 ? 0 : 1
  const base = darkEnough(brand.colors.base ?? hex(oklch(0.18, 0.04 * tint, h)))
  const baseEnd = darkEnough(brand.colors.baseEnd ?? hex(oklch(0.3, Math.min(p.c, 0.07), h)))
  const bgs = backgroundColors(brand, { start: base, end: baseEnd })
  const ink = hex(oklch(0.22, 0.03 * tint, h))
  return { light: minContrast(WHITE, bgs), dark: minContrast(ink, bgs) }
}

/** Gera todas as variáveis de cor de uma marca para um tema. */
export function deriveTokens(brand: BrandConfig, mode: ThemeMode): BrandTokens {
  const p = parse(brand.colors.primary)
  const h = p.h ?? 0
  const chroma = Math.min(p.c, 0.16)
  // Cor principal cinza (sem matiz): os neutros ficam cinza puro, sem puxar para o vermelho.
  const tint = p.c < 0.02 ? 0 : 1

  const ink = hex(oklch(0.22, 0.03 * tint, h))
  const inkSecondary = hex(oklch(0.46, 0.02 * tint, h))
  const lightSubtle = hex(oklch(0.965, 0.01 * tint, h))
  const strong = hex(oklch(0.58, chroma, h))
  const deep = hex(oklch(0.4, chroma * 0.8, h))
  // Cor de preenchimento (botões, selos): a cor escolhida, sem ajuste de contraste.
  const fill = hex(p)
  const onFill = readableOn(fill, ink)
  const gradientFrom = hex(oklch(0.66, Math.min(p.c, 0.18), h))
  // Botão em destaque (passar o mouse): degradê de action até deep, sempre com texto branco legível.
  const action = hex(oklch(0.54, chroma, h))
  const secondaryRaw = brand.colors.secondary ?? hex(oklch(0.72, 0.12, (h + 150) % 360))

  if (mode === 'dark') {
    // O fundo do tema escuro precisa ser escuro: cores claras escolhidas são escurecidas.
    const base = darkEnough(brand.colors.base ?? hex(oklch(0.18, 0.04 * tint, h)))
    const baseEnd = darkEnough(brand.colors.baseEnd ?? hex(oklch(0.3, Math.min(p.c, 0.07), h)))
    // As cores que o fundo realmente mostra (sólida, degradê ou malha) decidem o texto.
    const bgs =
      brand.background.style === 'image'
        ? [base, baseEnd]
        : backgroundColors(brand, { start: base, end: baseEnd })
    const tone = brand.textTone === 'auto' ? autoTextTone(bgs, ink) : brand.textTone
    const darkText = tone === 'dark'
    const dir = darkText ? 'down' : 'up'
    const primary = ensureContrast(brand.colors.primary, bgs, AA_TEXT, dir)
    return {
      'bg-app': base,
      'bg-app-end': baseEnd,
      'bg-surface': darkText ? 'rgb(255 255 255 / 35%)' : 'rgb(255 255 255 / 5%)',
      'bg-surface-raised': darkText ? 'rgb(255 255 255 / 50%)' : 'rgb(255 255 255 / 10%)',
      'bg-overlay': 'rgb(0 0 0 / 75%)',
      'bg-light': WHITE,
      'bg-light-subtle': lightSubtle,
      'content-primary': darkText ? ink : WHITE,
      'content-secondary': darkText ? inkSecondary : 'rgb(255 255 255 / 75%)',
      'content-muted': ensureContrast('#8f8f8f', bgs, AA_TEXT, dir),
      'content-on-light': ink,
      'content-on-light-secondary': inkSecondary,
      'content-on-brand': onFill,
      'content-on-action': WHITE,
      'brand-primary': primary,
      'brand-fill': fill,
      'brand-primary-hover': shift(primary, 0.06),
      'brand-primary-soft': shift(primary, 0.14, 0.6),
      'brand-primary-subtle': withAlpha(primary, 0.15),
      'brand-secondary': ensureContrast(secondaryRaw, bgs, AA_TEXT, dir),
      'brand-strong': strong,
      'brand-gradient-from': gradientFrom,
      'brand-gradient-to': deep,
      'brand-action': action,
      'line-subtle': darkText ? 'rgb(0 0 0 / 20%)' : 'rgb(255 255 255 / 25%)',
      'line-focus': primary,
      'line-light': hex(oklch(0.9, 0.01 * tint, h)),
    }
  }

  // Tema claro no padrão do IB: fundo sempre branco e a cor secundária vai para o texto.
  // Os blocos (atalhos, cartões de conteúdo) ganham um cinza bem claro para não sumir no branco.
  const baseEnd = WHITE
  const surface = hex(oklch(0.97, 0.006 * tint, h))
  const raised = hex(oklch(0.935, 0.01 * tint, h))
  const bgs = [WHITE, baseEnd, surface, raised]
  const primary = ensureContrast(brand.colors.primary, bgs, AA_TEXT, 'down')
  return {
    'bg-app': WHITE,
    'bg-app-end': baseEnd,
    'bg-surface': surface,
    'bg-surface-raised': raised,
    'bg-overlay': 'rgb(0 0 0 / 75%)',
    'bg-light': WHITE,
    'bg-light-subtle': lightSubtle,
    'content-primary': ensureContrast(secondaryRaw, bgs, AA_TEXT, 'down'),
    'content-secondary': ensureContrast(inkSecondary, bgs, AA_TEXT, 'down'),
    'content-muted': ensureContrast(hex(oklch(0.55, 0.015 * tint, h)), bgs, AA_TEXT, 'down'),
    'content-on-light': ink,
    'content-on-light-secondary': inkSecondary,
    'content-on-brand': onFill,
    'content-on-action': WHITE,
    'brand-primary': primary,
    'brand-fill': fill,
    'brand-primary-hover': shift(primary, -0.06),
    'brand-primary-soft': hex(oklch(0.9, chroma * 0.4, h)),
    'brand-primary-subtle': withAlpha(primary, 0.12),
    'brand-secondary': ensureContrast(secondaryRaw, bgs, AA_TEXT, 'down'),
    'brand-strong': strong,
    'brand-gradient-from': gradientFrom,
    'brand-gradient-to': deep,
    'brand-action': action,
    'line-subtle': hex(oklch(0.9, 0.01 * tint, h)),
    'line-focus': primary,
    'line-light': hex(oklch(0.9, 0.01 * tint, h)),
  }
}

/** Monta o CSS com as variáveis da marca para os dois temas. */
export function brandCss(brand: BrandConfig): string {
  const block = (mode: ThemeMode) =>
    Object.entries(deriveTokens(brand, mode))
      .map(([k, v]) => `--ib-${k}:${v};`)
      .join('')
  const fonts = `--ib-font-brand:'${brand.fonts.brand}';`
  return (
    // .ib-brand: devolve as cores da marca a um trecho dentro de uma área neutra
    // (.ib-tool, a ferramenta), como as prévias do editor "Monte seu banco".
    `:root,:root[data-theme='dark'],.ib-brand{${block('dark')}${fonts}}` +
    `:root[data-theme='light'],:root[data-theme='light'] .ib-brand{${block('light')}${fonts}}` +
    // .ib-brand-light: sempre no tema claro (a tela de login do IB é sempre branca).
    `.ib-brand-light{${block('light')}${fonts}}`
  )
}

export { wcagContrast }
