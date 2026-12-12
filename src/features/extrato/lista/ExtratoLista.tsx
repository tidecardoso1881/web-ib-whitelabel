import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronRight, Lock } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { formatDate } from '@/components/data/dates'
import { useHideValues } from '@/components/data/hideValues'
import { TwoLineCell } from '@/components/data/ListToolbar'
import { Money } from '@/components/data/Money'
import { columnsFor } from '@/components/data/tableSetup'
import { Badge } from '@/components/feedback/Badge'
import { useRecurso } from '@/config/useRecurso'
import { cn } from '@/lib/cn'
import type { Lancamento } from '@/servicos'
import { agruparLancamentos } from './agruparLancamentos'

interface ExtratoListaProps {
  itens: Lancamento[]
  saldosPorDia: ReadonlyMap<string, number>
  total: number
  onCarregarMais: () => void
  carregandoMais: boolean
  detalhePath: (id: string) => string
}

const col = columnsFor<Lancamento>()
const colunasComuns = [
  col.accessor('tipo', {
    header: 'Movimentação',
    enableSorting: false,
    cell: ({ row }) => (
      <span className="block py-1 wrap-anywhere whitespace-normal">
        <TwoLineCell main={row.original.tipo} sub={row.original.contraparte} />
      </span>
    ),
  }),
  col.accessor('canal', { header: 'Canal', enableSorting: false }),
  col.accessor('valor', {
    header: 'Valor',
    enableSorting: false,
    cell: ({ getValue }) => <ValorLancamento valor={getValue()} />,
  }),
]

const colunasDia = col.columns([
  col.accessor('data', {
    header: 'Hora',
    enableSorting: false,
    cell: ({ getValue }) => {
      const data = getValue()
      return data.length > 10 ? (
        <time dateTime={data}>{format(parseISO(data), 'HH:mm')}</time>
      ) : (
        <span aria-label="Horário não informado">—</span>
      )
    },
  }),
  ...colunasComuns,
])

const colunasFuturos = col.columns([
  col.accessor('data', {
    header: 'Data',
    enableSorting: false,
    cell: ({ getValue }) => <time dateTime={getValue()}>{formatDate(parseISO(getValue()))}</time>,
  }),
  ...colunasComuns,
  col.display({
    id: 'status',
    header: 'Situação',
    cell: () => <Badge tone="atencao">Agendado</Badge>,
  }),
])

function ValorLancamento({ valor }: { valor: number }) {
  const oculto = useHideValues()
  const cor = valor < 0 ? 'text-danger' : 'text-success'

  return (
    <span
      className={cn(
        'inline-flex rounded-sm px-2 py-1',
        oculto ? 'text-content' : ['bg-neutral-950', cor],
      )}
    >
      {valor > 0 && !oculto && '+'}
      <Money value={valor} />
    </span>
  )
}

function rotulo(item: Lancamento) {
  return `${item.contraparte} (${item.tipo})`
}

function idLancamento(item: Lancamento) {
  return item.id
}

export function ExtratoLista({
  itens,
  saldosPorDia,
  total,
  onCarregarMais,
  carregandoMais,
  detalhePath,
}: ExtratoListaProps) {
  const { dias, futuros } = agruparLancamentos(itens)
  const { liberado } = useRecurso('extrato.comprovante')
  const IconeDetalhe = liberado ? ChevronRight : Lock
  const acao = (item: Lancamento) => (
    <Link
      to={detalhePath(item.id)}
      aria-label={`Ver ${item.status === 'futuro' ? 'agendamento' : 'comprovante'} de ${rotulo(item)}${liberado ? '' : ' (bloqueado na demonstração)'}`}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-brand-primary after:absolute after:inset-0 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
    >
      <IconeDetalhe aria-hidden className="size-5" />
    </Link>
  )

  return (
    <div className="flex min-w-0 flex-col gap-6 [&_tbody_tr]:relative [&_tbody_tr:hover]:bg-surface-raised">
      {futuros.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="extrato-futuros">
          <h2 id="extrato-futuros" className="rounded-md bg-surface-raised px-3 py-2 text-subtitle">
            Futuros
          </h2>
          <DataTable
            key={futuros.length}
            caption="Lançamentos futuros"
            data={futuros}
            columns={colunasFuturos}
            getRowId={idLancamento}
            getRowLabel={rotulo}
            rowActions={acao}
            pageSize={0}
          />
        </section>
      )}
      {dias.map(([dia, lancamentos]) => {
        const data = parseISO(dia)
        const saldo = saldosPorDia.get(dia)
        return (
          <section key={dia} aria-labelledby={`extrato-dia-${dia}`} className="flex flex-col gap-2">
            <header className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-raised px-3 py-2">
              <h2 id={`extrato-dia-${dia}`}>
                <time dateTime={dia} className="flex items-center gap-3">
                  <span className="text-title font-bold">{format(data, 'dd')}</span>
                  <span className="text-detail text-content-secondary">
                    {format(data, "MMMM 'de' yyyy · EEEE", { locale: ptBR })}
                  </span>
                </time>
              </h2>
              {saldo !== undefined && (
                <dl className="flex flex-col text-right">
                  <dt className="text-detail text-content-secondary">Saldo do dia</dt>
                  <dd className="text-label text-content">
                    <Money value={saldo} />
                  </dd>
                </dl>
              )}
            </header>
            <DataTable
              key={lancamentos.length}
              caption={`Movimentações de ${formatDate(data)}`}
              data={lancamentos}
              columns={colunasDia}
              getRowId={idLancamento}
              getRowLabel={rotulo}
              rowActions={acao}
              pageSize={0}
            />
          </section>
        )
      })}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-detail text-content-secondary" role="status">
          {itens.length} de {total} lançamentos
        </p>
        {itens.length < total && (
          <Button
            variant="secondary"
            loading={carregandoMais}
            loadingText="Carregando mais lançamentos"
            onClick={onCarregarMais}
          >
            Carregar mais
          </Button>
        )}
      </div>
    </div>
  )
}
