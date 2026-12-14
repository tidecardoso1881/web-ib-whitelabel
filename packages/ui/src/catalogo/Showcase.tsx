import type { ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'

export type DemoSurface = 'stage' | 'light'

/**
 * Um "palco" de demonstração com título. Os palcos ficam lado a lado em duas colunas;
 * use `wide` para ocupar a linha inteira.
 */
export function Demo({
  title,
  surface = 'stage',
  wide = false,
  children,
  className,
}: {
  title: string
  surface?: DemoSurface
  wide?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <figure className={cn('flex min-w-0 flex-col gap-2', wide && 'md:col-span-2')}>
      <figcaption className="text-caption tracking-wide text-content-muted uppercase">
        {title}
      </figcaption>
      <div
        className={cn(
          'flex min-h-24 flex-1 flex-wrap items-center gap-4 rounded-lg border p-5',
          surface === 'stage'
            ? 'border-line-subtle bg-stage'
            : 'border-transparent bg-light text-content-on-light',
          className,
        )}
      >
        {children}
      </div>
    </figure>
  )
}

/** Grade de estados: uma linha por variante, uma coluna por estado. Ocupa a linha inteira. */
export function StateGrid({
  title,
  states,
  rows,
}: {
  title: string
  states: string[]
  rows: { label: string; cells: ReactNode[] }[]
}) {
  return (
    <figure className="flex min-w-0 flex-col gap-2 md:col-span-2">
      <figcaption className="text-caption tracking-wide text-content-muted uppercase">
        {title}
      </figcaption>
      <div className="overflow-x-auto rounded-lg border border-line-subtle bg-stage">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line-subtle">
              <th scope="col" className="w-32 p-3">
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
              <tr key={row.label} className="border-t border-line-subtle first:border-t-0">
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
    </figure>
  )
}
