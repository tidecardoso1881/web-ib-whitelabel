import type { BackgroundStyle, GradientType, LoginLayout } from '@/theme/brand/schema'
import type { ThemePreference } from '@/theme/brand/storage'

export const layoutLabels: Record<LoginLayout, string> = {
  'split-left': 'Imagem à esquerda',
  'split-right': 'Imagem à direita',
  'background-card': 'Imagem de fundo e cartão',
}

export const backgroundLabels: Record<BackgroundStyle, string> = {
  gradient: 'Degradê',
  solid: 'Cor sólida',
  image: 'Imagem',
}

export const themeLabels: Record<ThemePreference, string> = {
  dark: 'Escuro',
  light: 'Claro',
  system: 'Sistema',
}

export const gradientLabels: Record<GradientType, string> = {
  linear: 'Linear',
  radial: 'Radial',
  conic: 'Cônico',
  diamond: 'Diamante',
  mesh: 'Malha',
  repeating: 'Repetido',
}
