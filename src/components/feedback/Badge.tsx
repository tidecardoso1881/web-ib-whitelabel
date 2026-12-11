import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type BadgeTone = 'neutro' | 'sucesso' | 'atencao' | 'erro' | 'info'

const dot: Record<BadgeTone, string | null> = {
  neutro: null,
  sucesso: 'bg-success',
  atencao: 'bg-warning',
  erro: 'bg-danger',
  info: 'bg-info',
}

/**
 * Selo de status (Figma, telas de limites e solicitações): etiqueta discreta com
 * fundo translúcido. A cor aparece só num ponto, e o texto sempre diz o status,
 * para não depender da cor.
 */
export function Badge({
  tone = 'neutro',
  children,
  className,
}: {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}) {
  const color = dot[tone]
  return (
    <span
      className={cn(
        'inline-flex h-7 items-center gap-2 rounded-sm bg-surface-raised px-2.5 text-detail whitespace-nowrap text-content',
        className,
      )}
    >
      {color && <span aria-hidden className={cn('size-2 shrink-0 rounded-full', color)} />}
      {children}
    </span>
  )
}
