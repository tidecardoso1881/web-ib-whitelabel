import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PIX_BASE } from '../routes'

export interface Crumb {
  label: string
  to?: string
}

/**
 * Cabeçalho das telas do Pix: trilha (Início › Pix › tela) e título.
 * Provisório: quando o PageHeader e o Breadcrumb do benchmark entrarem no catálogo,
 * este arquivo passa a usá-los por dentro e nenhuma tela do Pix precisa mudar.
 */
export function PixPageHeader({
  title,
  description,
  actions,
  crumbs,
}: {
  title: string
  description?: ReactNode
  /** Botões à direita do título. */
  actions?: ReactNode
  /** Trilha antes do título. Padrão: Início › Pix (as telas internas não precisam passar). */
  crumbs?: Crumb[]
}) {
  const trail: Crumb[] = crumbs ?? [
    { label: 'Início', to: '/banco' },
    ...(title === 'Pix' ? [] : [{ label: 'Pix', to: PIX_BASE }]),
  ]
  return (
    <header className="flex flex-col gap-2">
      <nav aria-label="Você está em">
        <ol className="flex flex-wrap items-center gap-1 text-detail text-content-secondary">
          {trail.map((c) => (
            <li key={c.label} className="flex items-center gap-1">
              {c.to ? (
                <Link
                  to={c.to}
                  className="rounded-xs underline-offset-4 hover:text-content hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
                >
                  {c.label}
                </Link>
              ) : (
                <span>{c.label}</span>
              )}
              <ChevronRight aria-hidden className="size-3.5" />
            </li>
          ))}
          <li aria-current="page" className="text-content">
            {title}
          </li>
        </ol>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-title text-content">{title}</h1>
          {description && <p className="text-body text-content-secondary">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </header>
  )
}
