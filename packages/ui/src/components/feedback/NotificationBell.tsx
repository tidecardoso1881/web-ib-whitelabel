import type { ReactNode } from 'react'
import { Bell, ChevronRight, SquareCheck } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useState } from 'react'
import { cn } from '@ib/ui/lib/cn'

export interface NotificationItem {
  id: string
  title: string
  /** Texto do aviso; valores em dinheiro entram com <Money> para respeitar "Ocultar valores". */
  message: ReactNode
}

export interface NotificationBellProps {
  /** Notificações não lidas, da mais nova para a mais antiga. */
  items: NotificationItem[]
  onMarkRead: (id: string) => void
  onOpen: (id: string) => void
  onSeeAll: () => void
  /** Quantas aparecem na lista (padrão 3, como no Figma). */
  max?: number
  disabled?: boolean
}

/**
 * Sino de notificações do topo (Figma "Alerta"): círculo com o sino na cor da marca e o
 * número de não lidas; ao clicar, abre a lista branca com as mais recentes, o botão de
 * marcar como lida, a seta para abrir e "Ver todas as notificações".
 */
export function NotificationBell({
  items,
  onMarkRead,
  onOpen,
  onSeeAll,
  max = 3,
  disabled = false,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false)
  const count = items.length
  const label =
    count === 0
      ? 'Notificações, nenhuma nova'
      : `Notificações, ${count} ${count === 1 ? 'nova' : 'novas'}`
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        disabled={disabled}
        aria-label={label}
        className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-surface text-brand-primary hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus data-[state=open]:bg-surface-raised"
      >
        <Bell aria-hidden className="size-6" />
        {count > 0 && (
          <span
            aria-hidden
            className="absolute -right-0.5 -bottom-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-fill px-1 text-caption font-medium text-on-brand tabular-nums"
          >
            {count > 99 ? '99+' : count}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          aria-label="Notificações novas"
          className="z-50 w-sm max-w-[calc(100vw-1rem)] rounded-lg bg-light p-2 text-content-on-light shadow-md"
        >
          {count === 0 ? (
            <p className="px-3 py-4 text-detail text-content-on-light-secondary">
              Nenhuma notificação nova.
            </p>
          ) : (
            <ul className="flex flex-col">
              {items.slice(0, max).map((n) => (
                <li key={n.id} className="flex items-center gap-2 rounded-md px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-detail font-bold">{n.title}</p>
                    <p className="text-detail text-content-on-light-secondary">{n.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onMarkRead(n.id)}
                    aria-label={`Marcar como lida: ${n.title}`}
                    className={iconBtn}
                  >
                    <SquareCheck aria-hidden className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      onOpen(n.id)
                    }}
                    aria-label={`Abrir: ${n.title}`}
                    className={iconBtn}
                  >
                    <ChevronRight aria-hidden className="size-5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              onSeeAll()
            }}
            className={cn(
              'mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-detail font-bold hover:bg-light-subtle focus-visible:outline-2 focus-visible:outline-line-focus',
              count === 0 && 'justify-end',
            )}
          >
            Ver todas as notificações
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

const iconBtn =
  'flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-light-subtle focus-visible:outline-2 focus-visible:outline-line-focus'
