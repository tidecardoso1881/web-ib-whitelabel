import { Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Select as R } from 'radix-ui'
import { cn } from '@/lib/cn'
import { listPanelClass, optionClass } from '@/components/fields/Select'

export interface PaginationProps {
  /** Página atual, começando em 0. */
  pageIndex: number
  pageCount: number
  pageSize: number
  /** Total de linhas (para "1 - 25 de 120"). */
  total: number
  onPageChange: (pageIndex: number) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizes?: number[]
  /** Nome da navegação; precisa ser único na página (ex.: "Paginação dos boletos"). */
  label?: string
  className?: string
}

/** Páginas a mostrar: a primeira, a última e as vizinhas da atual, com "…" no meio. */
function visiblePages(current: number, count: number): (number | 'gap')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i)
  const pages = new Set([0, count - 1, current - 1, current, current + 1])
  const list = [...pages].filter((p) => p >= 0 && p < count).sort((a, b) => a - b)
  return list.flatMap((p, i) => (i > 0 && p - list[i - 1] > 1 ? ['gap' as const, p] : [p]))
}

const arrowClass =
  'flex size-8 items-center justify-center rounded-full bg-surface text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus disabled:cursor-not-allowed disabled:opacity-40'

/**
 * Paginação (Figma "Paginação padrão"): linhas por página à esquerda, setas e faixa
 * de linhas no meio, números de página à direita com a atual na cor da marca.
 */
export function Pagination({
  pageIndex,
  pageCount,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizes = [10, 25, 50, 100],
  label = 'Paginação',
  className,
}: PaginationProps) {
  // O tamanho atual sempre aparece na lista, mesmo fora dos padrões.
  const sizes = pageSizes.includes(pageSize)
    ? pageSizes
    : [...pageSizes, pageSize].sort((a, b) => a - b)
  const first = total === 0 ? 0 : pageIndex * pageSize + 1
  const last = Math.min(total, (pageIndex + 1) * pageSize)
  return (
    <nav
      aria-label={label}
      className={cn('flex flex-wrap items-center justify-between gap-4', className)}
    >
      {onPageSizeChange ? (
        <R.Root value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
          <R.Trigger
            aria-label="Linhas por página"
            className="group/size flex h-8 items-center gap-2 rounded-md bg-surface px-3 text-detail text-content outline-none hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            <R.Value />
            <span>linhas por página</span>
            <ChevronDown
              aria-hidden
              className="size-4 transition-transform duration-(--ib-duration-fast) group-data-[state=open]/size:rotate-180"
            />
          </R.Trigger>
          <R.Portal>
            <R.Content position="popper" sideOffset={4} className={listPanelClass}>
              <R.Viewport className="py-1">
                {sizes.map((s) => (
                  <R.Item key={s} value={String(s)} className={optionClass}>
                    <R.ItemText>{s}</R.ItemText>
                    <R.ItemIndicator>
                      <Check aria-hidden className="size-4" />
                    </R.ItemIndicator>
                  </R.Item>
                ))}
              </R.Viewport>
            </R.Content>
          </R.Portal>
        </R.Root>
      ) : (
        <span />
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Página anterior"
          disabled={pageIndex === 0}
          onClick={() => onPageChange(pageIndex - 1)}
          className={arrowClass}
        >
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        <span className="min-w-24 text-center text-detail text-content" aria-live="polite">
          {first} - {last} <span className="text-content-muted">de {total}</span>
        </span>
        <button
          type="button"
          aria-label="Próxima página"
          disabled={pageIndex >= pageCount - 1}
          onClick={() => onPageChange(pageIndex + 1)}
          className={arrowClass}
        >
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </div>

      <ol className="flex items-center gap-1">
        {visiblePages(pageIndex, pageCount).map((p, i) =>
          p === 'gap' ? (
            <li key={`gap-${i}`} aria-hidden className="px-1 text-detail text-content-muted">
              …
            </li>
          ) : (
            <li key={p}>
              <button
                type="button"
                onClick={() => onPageChange(p)}
                aria-label={`Página ${p + 1}`}
                aria-current={p === pageIndex ? 'page' : undefined}
                className={cn(
                  'flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-detail focus-visible:outline-2 focus-visible:outline-line-focus',
                  p === pageIndex
                    ? 'bg-brand-fill text-on-brand'
                    : 'text-content-secondary hover:bg-surface hover:text-content',
                )}
              >
                {p + 1}
              </button>
            </li>
          ),
        )}
      </ol>
    </nav>
  )
}
