import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Money } from '@/components/data/Money'
import { cn } from '@/lib/cn'

/** Linha "rótulo ... valor" usada em vários cards. */
export function Row({
  label,
  children,
  className,
}: {
  label: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-center justify-between gap-3 text-detail', className)}>
      <span className="min-w-0 truncate text-content-secondary">{label}</span>
      <span className="shrink-0 font-bold text-content">{children}</span>
    </div>
  )
}

/** Barra de proporção (Cobrança e Limites). A cor vem de um token. */
export function Bar({
  value,
  max,
  tone = 'brand',
}: {
  value: number
  max: number
  tone?: 'brand' | 'danger' | 'success'
}) {
  const pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0
  return (
    <div aria-hidden className="h-2 w-full overflow-hidden rounded-pill bg-surface-raised">
      <div
        className={cn(
          'h-full rounded-pill',
          tone === 'brand' && 'bg-brand-primary',
          tone === 'danger' && 'bg-danger',
          tone === 'success' && 'bg-success',
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

/** Campo de linha com botão de seta, como "Linha digitável" e "Buscar favorecido". */
export function InlineInput({ label, button }: { label: string; button: string }) {
  return (
    <div className="flex items-end gap-2">
      <input
        aria-label={label}
        placeholder={label}
        className="min-w-0 flex-1 border-b border-line-subtle bg-transparent py-1.5 text-detail text-content placeholder:text-content-secondary focus-visible:border-brand-primary focus-visible:outline-none"
      />
      <button
        type="button"
        aria-label={button}
        className="flex size-8 shrink-0 items-center justify-center rounded-md border border-brand-primary text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
      >
        <ArrowRight aria-hidden className="size-4" />
      </button>
    </div>
  )
}

/** Lista curta de movimentos com valor colorido por sinal. */
export function MoveList({
  title,
  items,
}: {
  title: string
  items: { id: string; descricao: string; valor: number }[]
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-caption text-content-secondary">{title}</p>
      <ul className="flex flex-col gap-1.5">
        {items.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-3 text-detail">
            <span className="min-w-0 truncate text-content">{m.descricao}</span>
            <Money
              value={m.valor}
              className={cn('shrink-0 font-bold', m.valor < 0 ? 'text-danger' : 'text-success')}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}
