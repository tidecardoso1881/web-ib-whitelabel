import { CircleAlert, Inbox, SearchX, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'

export type EmptyStateKind = 'vazio' | 'sem-resultado' | 'erro'

const icons: Record<EmptyStateKind, LucideIcon> = {
  vazio: Inbox,
  'sem-resultado': SearchX,
  erro: CircleAlert,
}

export interface EmptyStateProps {
  kind?: EmptyStateKind
  title: string
  children?: ReactNode
  /** Botão de saída, ex.: "Limpar filtros" ou "Tentar de novo". */
  action?: ReactNode
  /** compact: dentro de um card da Home; padrão: no lugar de uma lista inteira. */
  size?: 'md' | 'compact'
  className?: string
}

/**
 * Estado vazio, sem resultado ou com erro, no lugar de uma lista ou de um card
 * (Figma "Widget vazio"). Diz o que aconteceu e o que fazer a seguir. O erro é anunciado
 * ao leitor de tela na hora; os outros, quando a pessoa chega até ele.
 */
export function EmptyState({
  kind = 'vazio',
  title,
  children,
  action,
  size = 'md',
  className,
}: EmptyStateProps) {
  const Icon = icons[kind]
  return (
    <div
      role={kind === 'erro' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col items-center justify-center gap-3 text-center',
        size === 'md' ? 'px-6 py-12' : 'px-4 py-6',
        className,
      )}
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-full bg-surface',
          size === 'md' ? 'size-16' : 'size-12',
          kind === 'erro' ? 'text-danger' : 'text-brand-primary',
        )}
      >
        <Icon aria-hidden className={size === 'md' ? 'size-8' : 'size-6'} />
      </span>
      <p className={cn('text-content', size === 'md' ? 'text-subtitle' : 'text-body')}>{title}</p>
      {children && <div className="max-w-md text-detail text-content-secondary">{children}</div>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}
