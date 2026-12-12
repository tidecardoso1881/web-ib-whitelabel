import { ChevronDown, ChevronUp } from 'lucide-react'
import { useTable, type RowData, type RowSelectionState } from '@tanstack/react-table'
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Checkbox } from '@/components/controls/Checkbox'
import { cn } from '@/lib/cn'
import { Pagination } from './Pagination'
import { dataTableFeatures, type DataColumn } from './tableSetup'

export interface DataTableProps<T extends RowData> {
  /** Nome da tabela para o leitor de tela (ex.: "Boletos pendentes"). */
  caption: string
  data: T[]
  /** Colunas declaradas fora do componente (ou com useMemo), para não refazer a tabela. */
  columns: DataColumn<T>[]
  getRowId: (row: T) => string
  /** Como chamar uma linha no leitor de tela (ex.: "boleto 00123"). */
  getRowLabel: (row: T) => string
  /** Liga as caixas de marcação e o "Selecionar tudo". */
  selectable?: boolean
  /** Barra que aparece embaixo quando há linhas marcadas (ex.: "Aprovar selecionados"). */
  bulkActions?: (selected: T[], clear: () => void) => ReactNode
  /** Conteúdo que abre embaixo da linha (Figma "Resumo com linhas expansíveis"). */
  renderDetail?: (row: T) => ReactNode
  /** Ações no fim da linha (botão de detalhes, menu de três pontos). */
  rowActions?: (row: T) => ReactNode
  /** Linhas por página; 0 desliga a paginação. */
  pageSize?: number
  emptyText?: string
}

/**
 * Tabela de dados (Figma "Lista com abas, exportar, filtros e seleção"): cabeçalho na
 * cor da marca, ordenação por coluna, seleção com "Selecionar tudo", ações por linha,
 * detalhes que abrem embaixo e paginação.
 */
export function DataTable<T extends RowData>({
  caption,
  data,
  columns,
  getRowId,
  getRowLabel,
  selectable = false,
  bulkActions,
  renderDetail,
  rowActions,
  pageSize = 25,
  emptyText = 'Nada para mostrar.',
}: DataTableProps<T>) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  // A coluna de ações só fica fixa (com fundo) quando a tabela é mais larga que o espaço.
  // Sem rolagem lateral ela fica transparente, sobre o fundo que a tabela tiver.
  const scroller = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(false)
  useEffect(() => {
    const el = scroller.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const check = () => setOverflow(el.scrollWidth > el.clientWidth + 1)
    const ro = new ResizeObserver(check)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    check()
    return () => ro.disconnect()
  }, [])
  const stuck = overflow && 'sticky right-0 border-l border-line-subtle bg-surface'
  const paginate = pageSize > 0
  const table = useTable({
    features: dataTableFeatures,
    columns,
    data,
    getRowId,
    getRowCanExpand: () => !!renderDetail,
    enableRowSelection: selectable,
    enableSortingRemoval: false,
    initialState: { pagination: { pageIndex: 0, pageSize: paginate ? pageSize : data.length } },
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
  })

  const selected = useMemo(
    () => data.filter((r) => rowSelection[getRowId(r)]),
    [data, rowSelection, getRowId],
  )
  const clear = () => setRowSelection({})
  const rows = table.getRowModel().rows
  const leaf = table.getHeaderGroups().at(-1)?.headers ?? []
  const colCount = leaf.length + (selectable ? 1 : 0) + (renderDetail || rowActions ? 1 : 0)
  const all = table.getIsAllRowsSelected()
  const some = table.getIsSomeRowsSelected()
  const { pageIndex, pageSize: size } = table.state.pagination

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      {selectable && (
        <Checkbox
          label="Selecionar tudo"
          checked={all ? true : some ? 'indeterminate' : false}
          onCheckedChange={(c) => table.toggleAllRowsSelected(c)}
        />
      )}
      <div ref={scroller} className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {selectable && (
                <th scope="col" className="w-10 px-3">
                  <span className="sr-only">Selecionar</span>
                </th>
              )}
              {leaf.map((header) => {
                const sorted = header.column.getIsSorted()
                const canSort = header.column.getCanSort()
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={
                      sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined
                    }
                    className="h-row px-3 text-body font-normal whitespace-nowrap text-brand-primary"
                  >
                    {header.isPlaceholder ? null : canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="group/sort -mx-1 inline-flex items-center gap-2 rounded-sm px-1 focus-visible:outline-2 focus-visible:outline-line-focus"
                      >
                        <table.FlexRender header={header} />
                        {sorted === 'asc' ? (
                          <ChevronUp aria-hidden className="size-4" />
                        ) : (
                          <ChevronDown
                            aria-hidden
                            className={cn(
                              'size-4',
                              !sorted && 'opacity-60 group-hover/sort:opacity-100',
                            )}
                          />
                        )}
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </th>
                )
              })}
              {(renderDetail || rowActions) && (
                <th
                  scope="col"
                  className={cn(
                    'h-row px-3 text-right text-body font-normal text-brand-primary',
                    stuck,
                  )}
                >
                  {rowActions ? 'Ações' : <span className="sr-only">Detalhes</span>}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={colCount}
                  className="px-3 py-8 text-center text-body text-content-muted"
                >
                  {emptyText}
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const label = getRowLabel(row.original)
              const open = row.getIsExpanded()
              const detailId = `detalhe-${row.id}`
              return (
                <Fragment key={row.id}>
                  <tr
                    className={cn(
                      'border-b border-line-subtle',
                      row.getIsSelected() && 'bg-brand-primary-subtle',
                    )}
                  >
                    {selectable && (
                      <td className="w-10 px-3">
                        <Checkbox
                          hideLabel
                          label={`Selecionar ${label}`}
                          checked={row.getIsSelected()}
                          onCheckedChange={(c) => row.toggleSelected(c)}
                        />
                      </td>
                    )}
                    {row.getAllCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="h-row px-3 text-body whitespace-nowrap text-content"
                      >
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                    {(renderDetail || rowActions) && (
                      // Ações fixas à direita: continuam à mão ao rolar a tabela de lado.
                      <td className={cn('px-3', stuck)}>
                        <div className="flex items-center justify-end gap-2">
                          {rowActions?.(row.original)}
                          {renderDetail && (
                            <button
                              type="button"
                              onClick={() => row.toggleExpanded()}
                              aria-expanded={open}
                              aria-controls={open ? detailId : undefined}
                              aria-label={`${open ? 'Fechar' : 'Abrir'} detalhes de ${label}`}
                              className="flex size-8 items-center justify-center rounded-full bg-surface text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
                            >
                              <ChevronDown
                                aria-hidden
                                className={cn(
                                  'size-4 transition-transform duration-(--ib-duration-fast)',
                                  open && 'rotate-180',
                                )}
                              />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                  {open && renderDetail && (
                    <tr id={detailId} className="border-b border-line-subtle bg-surface">
                      <td colSpan={colCount} className="px-6 py-4">
                        {renderDetail(row.original)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
      {paginate && data.length > 0 && (
        <Pagination
          label={`Paginação: ${caption}`}
          pageIndex={pageIndex}
          pageCount={table.getPageCount()}
          pageSize={size}
          total={table.getRowCount()}
          onPageChange={(p) => table.setPageIndex(p)}
          onPageSizeChange={(s) => table.setPageSize(s)}
        />
      )}
      {bulkActions && selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-end gap-4 border-t border-line-subtle pt-4">
          <span className="mr-auto text-detail text-content-secondary" aria-live="polite">
            {selected.length} {selected.length === 1 ? 'selecionado' : 'selecionados'}
          </span>
          {bulkActions(selected, clear)}
        </div>
      )}
    </div>
  )
}
