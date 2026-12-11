import { cn } from '@/lib/cn'

export interface SpinnerProps {
  /** Texto lido pelo leitor de tela. */
  label?: string
  className?: string
}

/** Indicador de carregando. Usa a cor do texto em volta (currentColor). */
export function Spinner({ label = 'Carregando', className }: SpinnerProps) {
  return (
    <svg
      role="status"
      aria-label={label}
      viewBox="0 0 24 24"
      fill="none"
      className={cn('size-5 shrink-0 motion-safe:animate-spin', className)}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
