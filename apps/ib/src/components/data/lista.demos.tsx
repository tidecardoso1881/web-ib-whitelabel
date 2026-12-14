import { CircleCheck, Clock, Download, Eye, CircleX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Checkbox } from '@/components/controls/Checkbox'
import { Tabs } from '@/components/controls/Tabs'
import { Badge, type BadgeTone } from '@/components/feedback/Badge'
import { ActionsMenu } from '@/components/overlays/ActionsMenu'
import { DataTable } from './DataTable'
import { FilterSheet } from './FilterSheet'
import { ListToolbar, TwoLineCell } from './ListToolbar'
import { Money } from './Money'
import { formatDate } from './dates'
import { columnsFor } from './tableSetup'

/** Molde de lista PJ (benchmark): abas por status, barra padrão, status com ícone, duas linhas. */

type Status = 'Concluída' | 'Agendada' | 'Recusada'
interface Transacao {
  id: string
  data: Date
  favorecido: string
  banco: string
  tipo: string
  valor: number
  status: Status
}

const nomes = [
  'Comercial Sol Ltda.',
  'Gráfica Prisma Ltda.',
  'Carla Mendes',
  'Energia Clara S.A.',
  'João Ribeiro',
]
const tipos = ['Pix', 'TED', 'Boleto']
const status: Status[] = ['Concluída', 'Concluída', 'Agendada', 'Concluída', 'Recusada']
const dados: Transacao[] = Array.from({ length: 23 }, (_, i) => ({
  id: String(i + 1),
  data: new Date(2026, 11, 1 + (i % 11), 9 + (i % 8), (i * 17) % 60),
  favorecido: nomes[i % nomes.length],
  banco: `Banco ${String(100 + ((i * 7) % 200)).padStart(3, '0')} · Ag. 0001`,
  tipo: tipos[i % tipos.length],
  valor: 320 + ((i * 131) % 50) * 41.7,
  status: status[i % status.length],
}))

const STATUS: Record<Status, { tone: BadgeTone; icon: typeof CircleCheck }> = {
  Concluída: { tone: 'sucesso', icon: CircleCheck },
  Agendada: { tone: 'info', icon: Clock },
  Recusada: { tone: 'erro', icon: CircleX },
}

const c = columnsFor<Transacao>()
const columns = c.columns([
  c.accessor('data', {
    header: 'Data',
    sortFn: 'datetime',
    cell: (x) => <TwoLineCell main={formatDate(x.getValue())} sub={x.row.original.tipo} />,
  }),
  c.accessor('favorecido', {
    header: 'Favorecido',
    sortFn: 'text',
    cell: (x) => <TwoLineCell main={x.getValue()} sub={x.row.original.banco} />,
  }),
  c.accessor('status', {
    header: 'Status',
    enableSorting: false,
    cell: (x) => {
      const s = STATUS[x.getValue()]
      return (
        <Badge tone={s.tone} icon={s.icon}>
          {x.getValue()}
        </Badge>
      )
    },
  }),
  c.accessor('valor', {
    header: 'Valor',
    sortFn: 'basic',
    cell: (x) => <Money value={x.getValue()} />,
  }),
])

export function PjListDemo() {
  const [aba, setAba] = useState<'todas' | Status>('todas')
  const [open, setOpen] = useState(false)
  const [tiposOn, setTiposOn] = useState<string[]>([])
  const [draft, setDraft] = useState<string[]>([])
  const [msg, setMsg] = useState('')
  const base = useMemo(
    () => dados.filter((d) => tiposOn.length === 0 || tiposOn.includes(d.tipo)),
    [tiposOn],
  )
  const count = (s?: Status) => base.filter((d) => !s || d.status === s).length
  const table = (s?: Status) => (
    <DataTable
      caption={s ? `Transações ${s.toLowerCase()}s` : 'Todas as transações'}
      data={base.filter((d) => !s || d.status === s)}
      columns={columns}
      getRowId={(r) => r.id}
      getRowLabel={(r) => `transação para ${r.favorecido}`}
      pageSize={8}
      emptyText="Nenhuma transação com esses filtros."
      rowActions={(r) => (
        <ActionsMenu
          label={`Mais ações da transação para ${r.favorecido}`}
          actions={[
            { label: 'Detalhes', icon: Eye, onSelect: () => setMsg(`Detalhes: ${r.favorecido}`) },
            {
              label: 'Baixar comprovante',
              icon: Download,
              onSelect: () => setMsg(`Comprovante: ${r.favorecido}`),
            },
          ]}
        />
      )}
    />
  )
  return (
    <div className="flex w-full flex-col gap-3">
      <ListToolbar
        onDownload={() => setMsg('Tabela baixada (demonstração)')}
        onReload={() => setMsg('Lista atualizada')}
        onFilter={() => {
          setDraft(tiposOn)
          setOpen(true)
        }}
        activeFilters={tiposOn.length}
      >
        <span className="text-detail text-content-secondary">{count()} transações</span>
      </ListToolbar>
      <Tabs
        label="Situação das transações"
        value={aba}
        onValueChange={(v) => setAba(v as typeof aba)}
        items={[
          { value: 'todas', label: 'Todas', count: count(), content: table() },
          ...(['Concluída', 'Agendada', 'Recusada'] as Status[]).map((s) => ({
            value: s,
            label: `${s}s`,
            count: count(s),
            content: table(s),
          })),
        ]}
      />
      <p role="status" className="min-h-6 text-detail text-content-muted">
        {msg}
      </p>
      <FilterSheet
        open={open}
        onOpenChange={setOpen}
        defaultOpen={['tipo']}
        onClear={() => {
          setDraft([])
          setTiposOn([])
        }}
        onApply={() => {
          setTiposOn(draft)
          setOpen(false)
        }}
        sections={[
          {
            value: 'tipo',
            title: 'Tipo',
            content: (
              <div className="flex flex-col gap-3">
                {tipos.map((t) => (
                  <Checkbox
                    key={t}
                    label={t}
                    checked={draft.includes(t)}
                    onCheckedChange={(on) =>
                      setDraft((d) => (on ? [...d, t] : d.filter((x) => x !== t)))
                    }
                  />
                ))}
              </div>
            ),
          },
        ]}
      />
    </div>
  )
}
