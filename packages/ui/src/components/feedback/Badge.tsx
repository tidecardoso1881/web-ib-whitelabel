import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'

export type BadgeTone = 'neutro' | 'sucesso' | 'atencao' | 'erro' | 'info'

const dot: Record<BadgeTone, string | null> = {
  neutro: null,
  sucesso: 'bg-success',
  atencao: 'bg-warning',
  erro: 'bg-danger',
  info: 'bg-info',
}

const iconColor: Record<BadgeTone, string> = {
  neutro: 'text-content-secondary',
  sucesso: 'text-success',
  atencao: 'text-warning',
  erro: 'text-danger',
  info: 'text-info',
}

/**
 * Selo de status (Figma, telas de limites e solicitações): etiqueta discreta com
 * fundo translúcido. A cor aparece só num ponto, e o texto sempre diz o status,
 * para não depender da cor.
 */
export function Badge({
  tone = 'neutro',
  icon: Icon,
  children,
  className,
}: {
  tone?: BadgeTone
  /** Ícone do status no lugar do ponto (molde de lista PJ: status com ícone e texto). */
  icon?: LucideIcon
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
      {Icon ? (
        <Icon aria-hidden className={cn('size-4 shrink-0', iconColor[tone])} />
      ) : (
        color && <span aria-hidden className={cn('size-2 shrink-0 rounded-full', color)} />
      )}
      {children}
    </span>
  )
}
