import type { BrandConfig, GradientType } from './schema'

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
    case 'linear':
      return `linear-gradient(${angle}deg, ${a} ${stops[0]}%, ${b} ${stops[1]}%)`
    case 'radial': {
      // Sempre círculo (nunca elipse), com o centro pequeno e uma passagem suave: a dica de
      // cor no meio puxa a transição para perto do centro, sem borda marcada.
      const hint = Math.round(stops[0] + (stops[1] - stops[0]) * 0.3)
      return `radial-gradient(circle at 50% 50%, ${a} ${stops[0]}%, ${hint}%, ${b} ${stops[1]}%)`
    }
    case 'conic':
      return `conic-gradient(from ${angle}deg at 50% 50%, ${a}, ${b}, ${a})`
    case 'diamond':
      // Quatro quadrantes, cada um indo do centro para o canto: as linhas de mesma cor
      // formam um losango.
      return [
        `linear-gradient(to top left, ${a}, ${b} 50%) top left / calc(50% + 1px) calc(50% + 1px) no-repeat`,
        `linear-gradient(to top right, ${a}, ${b} 50%) top right / calc(50% + 1px) calc(50% + 1px) no-repeat`,
        `linear-gradient(to bottom left, ${a}, ${b} 50%) bottom left / calc(50% + 1px) calc(50% + 1px) no-repeat`,
        `linear-gradient(to bottom right, ${a}, ${b} 50%) bottom right / calc(50% + 1px) calc(50% + 1px) no-repeat`,
      ].join(', ')
    case 'mesh':
      return [
        `radial-gradient(at 15% 20%, ${a} 0, transparent 60%)`,
        `radial-gradient(at 85% 15%, ${c} 0, transparent 55%)`,
        `radial-gradient(at 80% 85%, ${b} 0, transparent 60%)`,
        `radial-gradient(at 20% 85%, ${d} 0, transparent 55%)`,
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
