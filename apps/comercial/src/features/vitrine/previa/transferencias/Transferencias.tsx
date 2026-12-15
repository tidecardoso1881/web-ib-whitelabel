import { Button } from '@ib/ui/actions/Button'
import { DataTable } from '@ib/ui/data/DataTable'
import { ListToolbar, TwoLineCell } from '@ib/ui/data/ListToolbar'
import { Money } from '@ib/ui/data/Money'
import { columnsFor } from '@ib/ui/data/tableSetup'
import { Badge } from '@ib/ui/feedback/Badge'
import { operacoes, semanaTransferencias } from '../dados'

const resumo = [
  { titulo: 'Enviado', situacao: 'Realizada', tom: 'sucesso' },
  { titulo: 'Agendado', situacao: 'Agendada', tom: 'info' },
  { titulo: 'Aguardando aprovação', situacao: 'Aguardando aprovação', tom: 'atencao' },
] as const

const coluna = columnsFor<(typeof operacoes)[number]>()
const colunas = [
  coluna.accessor('data', { header: 'Data' }),
  coluna.accessor('nome', {
    header: 'Operação',
    cell: ({ row }) => (
      <TwoLineCell
        main={row.original.nome}
        sub={row.original.canal === 'Boleto' ? 'Pagamento de boleto' : 'Transferência enviada'}
      />
    ),
  }),
  coluna.accessor('canal', { header: 'Canal' }),
  coluna.accessor('situacao', {
    header: 'Situação',
    enableSorting: false,
    cell: ({ getValue }) => (
      <Badge tone={resumo.find((item) => item.situacao === getValue())?.tom}>{getValue()}</Badge>
    ),
  }),
  coluna.accessor('valor', {
    header: 'Valor',
    enableSorting: false,
    cell: ({ getValue }) => <Money value={getValue()} />,
  }),
]

const somentePrevia = () => undefined

export function Transferencias() {
  return (
    <>
      <section className="space-y-3">
        <h2 className="text-title">Resumo da semana</h2>
        <p className="text-detail text-content-secondary">{semanaTransferencias}</p>
        <dl className="grid grid-cols-3 gap-3">
          {resumo.map(({ titulo, situacao }) => (
            <div key={titulo} className="space-y-2 rounded-lg bg-surface p-4">
              <dt className="text-detail text-content-secondary">{titulo}</dt>
              <dd className="text-title font-bold">
                <Money
                  value={operacoes.reduce(
                    (total, item) => (item.situacao === situacao ? total + item.valor : total),
                    0,
                  )}
                />
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="min-w-0 space-y-4 rounded-lg bg-surface p-4">
        <h2 className="text-title">Últimas transferências e pagamentos</h2>
        {/* O menu do Radix abriria fora da prévia antes de o clique ser interceptado. */}
        <div
          onPointerDownCapture={(event) => event.stopPropagation()}
          onKeyDownCapture={(event) => event.stopPropagation()}
        >
          <ListToolbar
            onDownload={somentePrevia}
            onReload={somentePrevia}
            onFilter={somentePrevia}
          />
        </div>
        <DataTable
          caption="Transferências e pagamentos"
          data={operacoes}
          columns={colunas}
          getRowId={({ data, nome }) => `${data}-${nome}`}
          getRowLabel={({ nome }) => nome}
          rowActions={({ situacao, nome }) =>
            situacao === 'Realizada' && (
              <Button variant="ghost" size="sm" aria-label={`Ver comprovante de ${nome}`}>
                Ver comprovante
              </Button>
            )
          }
        />
      </section>
    </>
  )
}
