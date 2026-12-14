import { Inbox, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'

/**
 * Dica de destaque (Figma): faixa na cor da marca que chama para uma ação, como
 * "Você tem boletos a receber. Clique aqui para conferir". A faixa inteira é o link.
 */
export function Highlight({
  icon: Icon = Inbox,
  children,
  action,
  href,
  onClick,
  className,
}: {
  icon?: LucideIcon
  children: ReactNode
  /** Texto do chamado, em negrito (ex.: "Clique aqui para conferir"). */
  action: string
  href?: string
  onClick?: () => void
  className?: string
}) {
  const cls = cn(
    'inline-flex max-w-full items-center gap-3 rounded-md bg-brand-fill px-4 py-2 text-left text-on-brand transition-colors duration-(--ib-duration-fast) hover:shadow-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus',
    className,
  )
  const inner = (
    <>
      <Icon aria-hidden className="size-6 shrink-0" />
      <span className="flex min-w-0 flex-col text-detail">
        <span>{children}</span> <span className="font-bold">{action}</span>
      </span>
    </>
  )
  return href ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  )
}
