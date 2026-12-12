import { ToggleButton } from '@/components/actions/ToggleButton'
import { Money } from './Money'
import { setHideValues, useHideValues } from './hideValues'
import { format } from 'date-fns'
import { CircleCheck, CircleX, Download, Eye, Funnel, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/actions/Button'
import { FilterChip } from '@/components/controls/ChipGroup'
import { ActionsMenu } from '@/components/overlays/ActionsMenu'
import { Calendar } from './Calendar'
import { CopyButton } from './CopyButton'
import { DataTable } from './DataTable'
import { Pagination } from './Pagination'
import { PeriodFilter } from './PeriodFilter'
import { boletos, brl, pct, resumo, type Boleto, type ResumoLinha } from './dados.data'
import { formatDate, periodLabel, presetRange, type Period } from './dates'
import { columnsFor } from './tableSetup'

/** Demonstrações interativas do catálogo de Dados. Dados fictícios. */

const b = columnsFor<Boleto>()
const boletoColumns = b.columns([
  b.accessor('nossoNumero', { header: 'Nosso Nº', sortFn: 'alphanumeric' }),
  b.accessor('emissao', {
    header: 'Emissão',
    sortFn: 'datetime',
    cell: (c) => formatDate(c.getValue()),
  }),
  b.accessor('usuario', { header: 'Usuário', sortFn: 'text' }),
  b.accessor('valor', {
    header: 'Valor (R$)',
    sortFn: 'basic',
    cell: (c) => <span className="tabular-nums">{brl(c.getValue())}</span>,
  }),
])

const copyColumns = b.columns([
  b.accessor('nossoNumero', {
    header: 'Nosso Nº',
    enableSorting: false,
    cell: (c) => (
      <span className="inline-flex items-center gap-1 tabular-nums">
        {c.getValue()}
        <CopyButton text={c.getValue()} label={`nosso número ${c.getValue()}`} />
      </span>
    ),
  }),
  b.accessor('emissao', {
    header: 'Lançamento',
    enableSorting: false,
    cell: (c) => format(c.getValue(), "dd/MM/yyyy '|' HH'h'mm"),
  }),
  b.accessor('valor', {
    header: 'Valor (R$)',
    enableSorting: false,
    cell: (c) => <span className="tabular-nums">{brl(c.getValue())}</span>,
  }),
])

const rowId = (r: { id: string }) => r.id
const boletoLabel = (r: Boleto) => `boleto ${r.nossoNumero}`

function useResult() {
  const [msg, setMsg] = useState('')
  const view = (
    <p role="status" className="min-h-6 text-detail text-content-muted">
      {msg}
    </p>
  )
  return [view, setMsg] as const
}

export function SelectableTableDemo() {
  const [result, setResult] = useResult()
  return (
    <div className="flex w-full flex-col gap-2">
      <DataTable
        caption="Boletos pendentes"
        data={boletos}
        columns={boletoColumns}
        getRowId={rowId}
        getRowLabel={boletoLabel}
        selectable
        pageSize={10}
        rowActions={(r) => (
          <ActionsMenu
            label={`Mais ações do ${boletoLabel(r)}`}
            actions={[
              {
                label: 'Ver detalhes',
                icon: Eye,
                onSelect: () => setResult(`Detalhes do ${boletoLabel(r)}`),
              },
              {
                label: 'Baixar PDF',
                icon: Download,
                onSelect: () => setResult(`PDF do ${boletoLabel(r)}`),
              },
            ]}
          />
        )}
        bulkActions={(sel, clear) => (
          <>
            <Button
              variant="secondary"
              icon={CircleX}
              onClick={() => {
                setResult(`${sel.length} reprovados`)
                clear()
              }}
            >
              Reprovar selecionados
            </Button>
            <Button
              variant="secondary"
              icon={CircleCheck}
              onClick={() => {
                setResult(`${sel.length} aprovados`)
                clear()
              }}
            >
              Aprovar selecionados
            </Button>
          </>
        )}
      />
      {result}
    </div>
  )
}

export function CopyTableDemo() {
  return (
    <DataTable
      caption="Lançamentos com nosso número"
      data={boletos.slice(0, 4)}
      columns={copyColumns}
      getRowId={rowId}
      getRowLabel={boletoLabel}
      pageSize={0}
    />
  )
}

const r = columnsFor<ResumoLinha>()
const total = resumo[0]
const resumoColumns = r.columns([
  r.accessor('situacao', { header: 'Emissão', enableSorting: false }),
  r.accessor('quantidade', {
    header: 'Quantidade',
    enableSorting: false,
    cell: (c) => (
      <span className="tabular-nums">
        {c.getValue().toLocaleString('pt-BR')} | {pct(c.getValue(), total.quantidade)}
      </span>
    ),
  }),
  r.accessor('valor', {
    header: 'R$ | %',
    enableSorting: false,
    cell: (c) => (
      <span className="tabular-nums">
        {brl(c.getValue())} | {pct(c.getValue(), total.valor)}
      </span>
    ),
  }),
])

export function ExpandableTableDemo() {
  return (
    <DataTable
      caption="Resumo de boletos por situação"
      data={resumo}
      columns={resumoColumns}
      getRowId={rowId}
      getRowLabel={(x) => x.situacao}
      pageSize={0}
      renderDetail={(x) => (
        <dl className="grid grid-cols-2 gap-4 text-detail sm:grid-cols-3">
          <div>
            <dt className="text-content-muted">Ticket médio</dt>
            <dd className="text-content tabular-nums">R$ {brl(x.valor / x.quantidade)}</dd>
          </div>
          <div>
            <dt className="text-content-muted">Parte do total</dt>
            <dd className="text-content tabular-nums">{pct(x.valor, total.valor)}</dd>
          </div>
          <div>
            <dt className="text-content-muted">Atualizado em</dt>
            <dd className="text-content">01/12/2026</dd>
          </div>
        </dl>
      )}
    />
  )
}

export function PaginationDemo() {
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(25)
  const totalRows = 240
  return (
    <Pagination
      pageIndex={page}
      pageCount={Math.ceil(totalRows / size)}
      pageSize={size}
      total={totalRows}
      onPageChange={setPage}
      onPageSizeChange={(s) => {
        setSize(s)
        setPage(0)
      }}
    />
  )
}

export function CalendarDemo() {
  const [day, setDay] = useState<Date | undefined>(new Date(2026, 7, 15))
  return (
    <div className="flex flex-col items-start gap-3">
      <Calendar mode="single" selected={day} onSelect={setDay} defaultMonth={new Date(2026, 7)} />
      <p role="status" className="text-detail text-content-muted">
        {day ? `Escolhido: ${formatDate(day)}` : 'Nenhum dia escolhido'}
      </p>
    </div>
  )
}

export function PeriodFilterDemo() {
  const empty: Period = { preset: '30', ...presetRange('30') }
  const [draft, setDraft] = useState<Period>(empty)
  const [applied, setApplied] = useState<Period | undefined>()
  const incomplete =
    draft.preset === 'personalizado' && (!draft.from || !draft.to || draft.to < draft.from)
  return (
    <div className="flex w-full flex-col gap-6">
      <div className="max-w-sm">
        <PeriodFilter value={draft} onChange={setDraft} />
      </div>
      <div className="flex max-w-sm justify-between gap-4">
        <Button
          variant="secondary"
          icon={X}
          onClick={() => {
            setDraft(empty)
            setApplied(undefined)
          }}
        >
          Limpar
        </Button>
        <Button
          variant="secondary"
          icon={Funnel}
          disabled={incomplete}
          onClick={() => setApplied(draft)}
        >
          Filtrar
        </Button>
      </div>
      <div className="flex min-h-8 flex-wrap gap-2" aria-live="polite">
        {applied && (
          <FilterChip
            label={`Período: ${periodLabel(applied)}`}
            onRemove={() => setApplied(undefined)}
          />
        )}
      </div>
    </div>
  )
}

/** Valores em dinheiro com o botão "Ocultar valores", que vale para todos de uma vez. */
export function MoneyDemo() {
  const hidden = useHideValues()
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Money value={248930.15} className="text-subtitle font-bold" />
      <Money value={-1250} className="text-body" />
      <Money value={0.5} className="text-body" />
      <ToggleButton size="sm" pressed={hidden} onPressedChange={setHideValues}>
        Ocultar valores
      </ToggleButton>
    </div>
  )
}
