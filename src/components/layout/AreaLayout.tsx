import type { ComponentProps, ReactNode } from 'react'
import { Construction } from 'lucide-react'
import { Link } from 'react-router'
import { ShortcutStrip } from '@/components/actions/ShortcutStrip'
import { EmptyState } from '@/components/feedback/EmptyState'
import { PageHeader, type PageHeaderProps } from '@/components/navigation/PageHeader'

export interface AreaLayoutProps extends Omit<PageHeaderProps, 'className'> {
  children: ReactNode
  shortcuts?: ComponentProps<typeof ShortcutStrip>
}

export function AreaLayout({
  children,
  shortcuts,
  helpTo = '/banco/ajuda',
  ...header
}: AreaLayoutProps) {
  return (
    <section className="flex flex-1 flex-col gap-6">
      <PageHeader {...header} helpTo={helpTo} />
      {shortcuts && <ShortcutStrip key={shortcuts.storageKey} {...shortcuts} />}
      {children}
    </section>
  )
}

export function AreaEmConstrucao({
  titulo,
  area,
}: {
  titulo: string
  area?: { label: string; to?: string }
}) {
  return (
    <AreaLayout
      title={titulo}
      crumbs={[{ label: 'Início', to: '/banco' }, ...(area ? [area] : []), { label: titulo }]}
      helpTo={titulo === 'Ajuda' ? null : undefined}
    >
      <EmptyState
        title="Em construção nesta rodada"
        className="rounded-lg bg-surface shadow-card"
      />
    </AreaLayout>
  )
}

export function EmBreveInterno({
  feature,
  voltar,
}: {
  feature: string
  voltar?: { label: string; to: string }
}) {
  return (
    <div className="rounded-lg bg-surface shadow-card">
      <EmptyState
        title="Em breve nesta demonstração"
        action={
          voltar && (
            <Link
              to={voltar.to}
              className="text-label text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              {voltar.label}
            </Link>
          )
        }
      >
        <span className="inline-flex items-center gap-2">
          <Construction aria-hidden className="size-4" />
          {feature}
        </span>
      </EmptyState>
    </div>
  )
}
