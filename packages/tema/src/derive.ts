import { clampChroma, converter, formatHex, interpolate, wcagContrast, type Oklch } from 'culori'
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
  'content-danger',
] as const

export type BrandTokenName = (typeof brandTokenNames)[number]
export type BrandTokens = Record<BrandTokenName, string>

/** Contraste mínimo WCAG AA para texto normal. */
export const AA_TEXT = 4.5

const WHITE = '#ffffff'

/**
 * Vermelho de erro do Figma (feedback-danger, igual em todos os temas). Como texto sobre o fundo do
 * tema (content-danger), no escuro fica como está; no claro é escurecido até ter contraste AA
 * (sobre branco, o do Figma dá menos de 4,5:1). O feedback-danger em si não muda: ele também
 * aparece sobre fundos escuros fixos, como o selo do valor no extrato.
 */
const DANGER = '#f84b4b'

/** Quanto da cor da marca entra no fundo do botão sem borda ao passar o mouse, no tema claro. */
const SUBTLE_LIGHT = 0.12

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
 * A cor que se vê quando `color` é pintada com `alpha` por cima de `background`, como o CSS faz.
 * O alfa é o de 8 bits do `#rrggbbaa` que `withAlpha` escreve, não o número exato.
 */
function over(color: string, alpha: number, background: string): string {
  return formatHex(interpolate([background, color], 'rgb')(Math.round(alpha * 255) / 255))
}

/** Folga sobre o AA no fundo tingido: o navegador arredonda cada canal da mistura. */
const TINT_MARGIN = 0.05

/**
 * Como `ensureContrast`, e também contra o fundo tingido pela própria cor (ela a `alpha` por cima
 * de cada fundo): é o fundo do botão sem borda ao passar o mouse, com o texto na mesma cor.
 * Escurecer (ou clarear) a cor muda o tingido, então repete até os dois conferirem.
 */
function ensureContrastWithTint(
  color: string,
  backgrounds: string[],
  alpha: number,
  target: number,
  direction: 'up' | 'down',
): string {
  let out = ensureContrast(color, backgrounds, target, direction)
  for (let i = 0; i < 10; i++) {
    // Escurecer (ou clarear) só aumenta o contraste com os fundos lisos: basta olhar os tingidos.
    const tinted = backgrounds.map((bg) => over(out, alpha, bg))
    const next = ensureContrast(out, tinted, target + TINT_MARGIN, direction)
    if (next === out) break
    out = next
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

/** Cores que o fundo do tema escuro realmente mostra (sólida, degradê ou malha). */
export function darkBackgrounds(brand: BrandConfig): string[] {
  const p = parse(brand.colors.primary)
  const h = p.h ?? 0
  const tint = p.c < 0.02 ? 0 : 1
  const base = darkEnough(brand.colors.base ?? hex(oklch(0.18, 0.04 * tint, h)))
  const baseEnd = darkEnough(brand.colors.baseEnd ?? hex(oklch(0.3, Math.min(p.c, 0.07), h)))
  if (brand.background.style === 'image') return [base, baseEnd]
  const all = backgroundColors(brand, { start: base, end: baseEnd })
  const used = brand.background.style === 'solid' ? 1 : brand.background.gradient === 'mesh' ? 4 : 2
  return all.slice(0, used)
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
    const bgs = darkBackgrounds(brand)
    const text = brand.colors.text ?? WHITE
    const primary = ensureContrast(brand.colors.primary, bgs, AA_TEXT, 'up')
    return {
      'bg-app': base,
      'bg-app-end': baseEnd,
      'bg-surface': 'rgb(255 255 255 / 5%)',
      'bg-surface-raised': 'rgb(255 255 255 / 10%)',
      'bg-overlay': 'rgb(0 0 0 / 75%)',
      'bg-light': WHITE,
      'bg-light-subtle': lightSubtle,
      'content-primary': text,
      'content-secondary': brand.colors.text ? withAlpha(text, 0.75) : 'rgb(255 255 255 / 75%)',
      'content-muted': ensureContrast('#8f8f8f', bgs, AA_TEXT, 'up'),
      'content-on-light': ink,
      'content-on-light-secondary': inkSecondary,
      'content-on-brand': onFill,
      'content-on-action': WHITE,
      'brand-primary': primary,
      'brand-fill': fill,
      'brand-primary-hover': shift(primary, 0.06),
      'brand-primary-soft': shift(primary, 0.14, 0.6),
      'brand-primary-subtle': withAlpha(primary, 0.15),
      'brand-secondary': ensureContrast(secondaryRaw, bgs, AA_TEXT, 'up'),
      'brand-strong': strong,
      'brand-gradient-from': gradientFrom,
      'brand-gradient-to': deep,
      'brand-action': action,
      'line-subtle': 'rgb(255 255 255 / 25%)',
      'line-focus': primary,
      'line-light': hex(oklch(0.9, 0.01 * tint, h)),
      'content-danger': DANGER,
    }
  }

  // Tema claro no padrão do IB: fundo sempre branco e a cor secundária vai para o texto.
  // Os blocos (atalhos, cartões de conteúdo) ganham um cinza bem claro para não sumir no branco.
  const baseEnd = WHITE
  const surface = hex(oklch(0.97, 0.006 * tint, h))
  const raised = hex(oklch(0.935, 0.01 * tint, h))
  const bgs = [WHITE, baseEnd, surface, raised]
  const primary = ensureContrastWithTint(brand.colors.primary, bgs, SUBTLE_LIGHT, AA_TEXT, 'down')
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
    'brand-primary-subtle': withAlpha(primary, SUBTLE_LIGHT),
    'brand-secondary': ensureContrast(secondaryRaw, bgs, AA_TEXT, 'down'),
    'brand-strong': strong,
    'brand-gradient-from': gradientFrom,
    'brand-gradient-to': deep,
    'brand-action': action,
    'line-subtle': hex(oklch(0.9, 0.01 * tint, h)),
    'line-focus': primary,
    'line-light': hex(oklch(0.9, 0.01 * tint, h)),
    'content-danger': ensureContrast(DANGER, bgs, AA_TEXT, 'down'),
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
