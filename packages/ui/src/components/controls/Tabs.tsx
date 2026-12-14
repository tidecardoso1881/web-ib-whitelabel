import { Tabs as R } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'

export interface TabItem {
  value: string
  label: string
  /** Número ao lado do nome (ex.: quantos itens tem a aba). */
  count?: number
  content: ReactNode
  disabled?: boolean
}

export interface TabsProps {
  /** Nome do conjunto de abas, para o leitor de tela. */
  label: string
  items: TabItem[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  className?: string
}

/**
 * Abas (Figma "Tab"): a aba ativa fica na cor da marca com uma linha embaixo; as
 * outras ficam apagadas. Setas do teclado andam entre as abas.
 */
export function Tabs({ label, items, value, defaultValue, onValueChange, className }: TabsProps) {
  return (
    <R.Root
      value={value}
      defaultValue={defaultValue ?? items[0]?.value}
      onValueChange={onValueChange}
      className={cn('flex min-w-0 flex-col gap-5', className)}
    >
      <R.List
        aria-label={label}
        className="flex gap-6 overflow-x-auto overflow-y-hidden border-b border-line-subtle"
      >
        {items.map((t) => (
          <R.Trigger
            key={t.value}
            value={t.value}
            disabled={t.disabled}
            className="flex shrink-0 items-center gap-2 border-b-2 border-transparent py-1.5 text-body whitespace-nowrap text-content-muted transition-colors duration-(--ib-duration-fast) outline-none hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus disabled:cursor-not-allowed disabled:opacity-50 data-[state=active]:border-brand-primary data-[state=active]:text-brand-primary"
          >
            {t.label}
            {t.count !== undefined && (
              <span className="rounded-pill bg-surface-raised px-2 text-caption text-content">
                {t.count}
              </span>
            )}
          </R.Trigger>
        ))}
      </R.List>
      {items.map((t) => (
        <R.Content
          key={t.value}
          value={t.value}
          className="outline-none focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          {t.content}
        </R.Content>
      ))}
    </R.Root>
  )
}
