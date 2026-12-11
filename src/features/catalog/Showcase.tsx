import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type DemoSurface = 'app' | 'surface' | 'light'

const surfaceClass: Record<DemoSurface, string> = {
  app: 'border border-line-subtle',
  surface: 'bg-surface',
  light: 'bg-light text-content-on-light',
}

/** Um quadro de demonstração com título, usado nas páginas do catálogo. */
export function Demo({
  title,
  surface = 'app',
  children,
  className,
}: {
  title: string
  surface?: DemoSurface
  children: ReactNode
  className?: string
}) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="text-caption text-content-muted">{title}</figcaption>
      <div
        className={cn(
          'flex flex-wrap items-center gap-3 rounded-lg p-4',
          surfaceClass[surface],
          className,
        )}
      >
        {children}
      </div>
    </figure>
  )
}

/** Grade de estados: uma linha por variante, uma coluna por estado. */
export function StateGrid({
  states,
  rows,
}: {
  states: string[]
  rows: { label: string; cells: ReactNode[] }[]
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line-subtle">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            <th scope="col" className="p-3 text-caption text-content-muted">
              <span className="sr-only">Variante</span>
            </th>
            {states.map((s) => (
              <th key={s} scope="col" className="p-3 text-caption font-normal text-content-muted">
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-line-subtle">
              <th scope="row" className="p-3 text-detail font-normal text-content-secondary">
                {row.label}
              </th>
              {row.cells.map((cell, i) => (
                <td key={`${row.label}-${i}`} className="p-3 align-middle">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
