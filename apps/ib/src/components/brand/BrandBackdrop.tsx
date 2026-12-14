import { useBrand } from '@/theme/BrandContext'
import { brandBackgroundCss } from '@/theme/brand/background'

/**
 * Fundo do internet banking com o tipo escolhido (cor sólida ou um dos degradês).
 * Fica atrás do conteúdo, preenchendo o elemento pai (que precisa ser `relative`).
 */
export function BrandBackdrop({ className = 'absolute inset-0' }: { className?: string }) {
  const { brand, tokens, theme } = useBrand()
  // No tema claro o fundo do IB é sempre branco; o fundo escolhido vale no escuro.
  const background =
    theme === 'light'
      ? tokens['bg-app']
      : brandBackgroundCss(brand, { start: tokens['bg-app'], end: tokens['bg-app-end'] })
  return <div aria-hidden data-testid="fundo" className={className} style={{ background }} />
}
