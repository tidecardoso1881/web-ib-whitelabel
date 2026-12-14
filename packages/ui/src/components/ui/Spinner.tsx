import { cn } from '@ib/ui/lib/cn'

const sizes = { sm: 'size-4', md: 'size-5', lg: 'size-8' } as const

export interface SpinnerProps {
  /** sm 16 px (em textos e botões pequenos), md 20 px, lg 32 px. */
  size?: keyof typeof sizes
  /**
   * Texto lido pelo leitor de tela. Use `null` quando já houver texto visível ao lado
   * (ex.: dentro de um botão "Enviando"): o ícone vira só decoração.
   */
  label?: string | null
  /** Para cor e espaçamento. O tamanho vem da prop `size`. */
  className?: string
}

/**
 * Indicador de carregando. Usa a cor do texto em volta (currentColor).
 * Quando o sistema pede menos movimento, gira mais devagar em vez de parar, para não parecer travado.
 */
export function Spinner({ size = 'md', label = 'Carregando', className }: SpinnerProps) {
  const a11y = label === null ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label }
  return (
    <svg
      {...a11y}
      viewBox="0 0 24 24"
      fill="none"
      className={cn(
        'shrink-0 motion-safe:animate-spin motion-reduce:animate-spin-calm',
        sizes[size],
        className,
      )}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
