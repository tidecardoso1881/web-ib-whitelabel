import { ChevronRight, CircleHelp } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@ib/ui/lib/cn'

export interface Crumb {
  label: string
  /** Sem endereço: é a tela atual (último item). */
  to?: string
}

/** Trilha de navegação: "Início > Extrato > Comprovante". A tela atual não é link. */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Você está em">
      <ol className="flex flex-wrap items-center gap-1 text-caption text-content-secondary">
        {items.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center gap-1">
            {i > 0 && <ChevronRight aria-hidden className="size-3" />}
            {c.to ? (
              <Link
                to={c.to}
                className="rounded-sm hover:text-content hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
              >
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-content">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export interface PageHeaderProps {
  title: ReactNode
  /** Uma linha que diz para que serve a tela. */
  subtitle?: ReactNode
  /** Trilha até aqui; na Início fica de fora. */
  crumbs?: Crumb[]
  /** Ações à direita (ex.: "Organizar tela"). */
  actions?: ReactNode
  /** Link de ajuda no canto; padrão: a área Ajuda. */
  helpTo?: string | null
  className?: string
}

/**
 * Cabeçalho padrão de toda tela do banco: trilha, título, subtítulo de uma linha, ações à
 * direita e ajuda no canto. Mesmo lugar para a mesma coisa em todas as áreas.
 */
export function PageHeader({
  title,
  subtitle,
  crumbs,
  actions,
  helpTo = '/banco/em-breve/ajuda',
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('flex flex-col gap-2', className)}>
      {crumbs && crumbs.length > 0 && <Breadcrumb items={crumbs} />}
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="mr-auto flex min-w-0 flex-col gap-1">
          <h1 className="text-page-title text-content">{title}</h1>
          {subtitle && <p className="text-body text-content-secondary">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {actions}
          {helpTo && (
            <Link
              to={helpTo}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-detail text-content-secondary hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              <CircleHelp aria-hidden className="size-4" />
              Ajuda
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
