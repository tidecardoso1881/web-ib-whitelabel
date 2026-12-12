import { formatHex, formatRgb, interpolate, parse } from 'culori'
import type { BrandConfig, GradientType } from './schema'

/** Distância mínima entre as alças da régua, em %: abaixo disso a passagem fica dura. */
export const MIN_GAP = 20

/** Garante a distância mínima entre início e fim, abrindo em volta do meio se preciso. */
export function safeStops([s0, s1]: readonly [number, number]): [number, number] {
  if (s1 - s0 >= MIN_GAP) return [s0, s1]
  const mid = Math.min(100 - MIN_GAP / 2, Math.max(MIN_GAP / 2, (s0 + s1) / 2))
  return [mid - MIN_GAP / 2, mid + MIN_GAP / 2]
}

const STEPS = 8
/** Curva suave (smoothstep): começa e termina devagar, sem a linha marcada nas pontas. */
const ease = (t: number) => t * t * (3 - 2 * t)
const round = (n: number) => Math.round(n * 10) / 10

/**
 * Paradas intermediárias da cor `a` até `b` entre `from` e `to` (em `unit`), misturadas em
 * Oklab (espaço de percepção) e espaçadas por uma curva suave, para a passagem não ficar
 * dura nem com tons sujos no meio. Com `fade`, usa só a cor `b`, indo de transparente até
 * ela ('in') ou dela até transparente ('out').
 */
export function easedStops(
  a: string,
  b: string,
  from: number,
  to: number,
  unit = '%',
  fade?: 'in' | 'out',
): string {
  const mix = interpolate([a, b], 'oklab')
  const out: string[] = []
  for (let i = 0; i <= STEPS; i += 1) {
    const t = ease(i / STEPS)
    const solid = parse(b)
    const color =
      fade && solid
        ? formatRgb({ ...solid, alpha: round(fade === 'in' ? t : 1 - t) })
        : formatHex(mix(t)).toUpperCase()
    out.push(`${color} ${round(from + ((to - from) * i) / STEPS)}${unit}`)
  }
  return out.join(', ')
}

/** Tipos de degradê que aparecem no editor ("Repetido" saiu a pedido do Tide). */
export const GRADIENT_CHOICES: readonly GradientType[] = [
  'linear',
  'radial',
  'conic',
  'diamond',
  'mesh',
]

/** Tipos de degradê que usam o ângulo. */
export const ANGLED: readonly GradientType[] = ['linear', 'conic', 'repeating']

/** Quantos pontos de cor cada tipo de fundo usa. */
export function stopCount(brand: BrandConfig): number {
  if (brand.background.style === 'solid') return 1
  return brand.background.gradient === 'mesh' ? 4 : 2
}

/**
 * Cores do fundo, completando o que faltar: as do próprio fundo, depois as do tema
 * (início e fim do fundo) e, na malha, as cores da marca.
 */
export function backgroundColors(
  brand: BrandConfig,
  theme: { start: string; end: string },
): string[] {
  const fallback = [
    theme.start,
    theme.end,
    brand.colors.secondary ?? brand.colors.primary,
    brand.colors.primary,
  ]
  const own = brand.background.colors ?? []
  return fallback.slice(0, stopCount(brand)).map((c, i) => own[i] ?? c)
}

/** Monta o CSS `background` do fundo a partir do tipo, do ângulo e das cores. */
export function backgroundCss(
  type: GradientType | 'solid',
  angle: number,
  colors: readonly string[],
  stops: readonly [number, number] = [0, 100],
): string {
  const [a, b = a, c = b, d = a] = colors
  switch (type) {
    case 'solid':
      return a
    case 'linear': {
      const [s0, s1] = safeStops(stops)
      return `linear-gradient(${angle}deg, ${easedStops(a, b, s0, s1)})`
    }
    case 'radial': {
      // Sempre círculo (nunca elipse), centro pequeno e passagem suave até a cor final.
      const [s0, s1] = safeStops(stops)
      return `radial-gradient(circle at 50% 50%, ${easedStops(a, b, s0, s1)})`
    }
    case 'conic': {
      // Um feixe da cor inicial saindo do centro, que se apaga na cor final antes das bordas.
      const [s0, s1] = safeStops(stops)
      return [
        `radial-gradient(circle at 50% 50%, ${easedStops(b, b, s0, s1 * 0.8, '%', 'in')})`,
        `conic-gradient(from ${angle}deg at 50% 50%, ${easedStops(a, b, 0, 90, 'deg')}, ${easedStops(b, a, 270, 360, 'deg')})`,
      ].join(', ')
    }
    case 'diamond': {
      // Losango pequeno no centro: cada quadrante vai do centro para o canto e chega à cor
      // final antes do meio do caminho, com passagem suave.
      const [s0, s1] = safeStops(stops)
      const q = (dir: string, pos: string) =>
        `linear-gradient(to ${dir}, ${easedStops(a, b, s0 * 0.45, s1 * 0.45)}) ${pos} / calc(50% + 1px) calc(50% + 1px) no-repeat`
      return [
        q('top left', 'top left'),
        q('top right', 'top right'),
        q('bottom left', 'bottom left'),
        q('bottom right', 'bottom right'),
      ].join(', ')
    }
    case 'mesh':
      return [
        `radial-gradient(at 15% 20%, ${easedStops(a, a, 0, 60, '%', 'out')})`,
        `radial-gradient(at 85% 15%, ${easedStops(c, c, 0, 55, '%', 'out')})`,
        `radial-gradient(at 80% 85%, ${easedStops(b, b, 0, 60, '%', 'out')})`,
        `radial-gradient(at 20% 85%, ${easedStops(d, d, 0, 55, '%', 'out')})`,
        a,
      ].join(', ')
    case 'repeating':
      return `repeating-linear-gradient(${angle}deg, ${a} 0, ${b} 40px, ${a} 80px)`
  }
}

/** CSS do fundo de uma marca, já com as cores completadas. */
export function brandBackgroundCss(
  brand: BrandConfig,
  theme: { start: string; end: string },
): string {
  const type = brand.background.style === 'solid' ? 'solid' : brand.background.gradient
  const { angle, stops } = brand.background
  return backgroundCss(type, angle, backgroundColors(brand, theme), stops)
}
