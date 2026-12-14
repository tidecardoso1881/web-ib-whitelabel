import { cn } from '@ib/ui/lib/cn'

/**
 * Bloco de carregamento (Figma "Home - LOADING EXEMPLO"): forma do conteúdo que vai chegar,
 * em translúcido. Pulsa devagar; com "reduzir movimento" fica parado, mas continua visível.
 * É decorativo: quem avisa o leitor de tela é o SkeletonGroup.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('rounded-lg bg-surface motion-safe:animate-pulse', className)} />
  )
}

/** Envolve os blocos e anuncia "Carregando…" uma vez para o leitor de tela. */
export function SkeletonGroup({
  label = 'Carregando',
  className,
  children,
}: {
  label?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  )
}
