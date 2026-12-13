import { Check, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { DataTable } from '@/components/data/DataTable'
import { DateField } from '@/components/data/DateField'
import { FilterSheet } from '@/components/data/FilterSheet'
import { ListToolbar, TwoLineCell } from '@/components/data/ListToolbar'
import { Money } from '@/components/data/Money'
import { useHideValues } from '@/components/data/hideValues'
import type { DataColumn } from '@/components/data/tableSetup'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { idPendencia, nomePendencia } from '../comum/colunasPendencia'
import { useAprovacoes } from '../comum/useAprovacoes'
import { baixarHistorico } from './baixarHistorico'
import {
  filtrarHistorico,
  filtrosIniciais,
  rotuloDecisao,
  type RegistroHistorico,
} from './historico'

const opcoesDecisao = [
  { value: 'todas', label: 'Todas' },
  { value: 'aprovada', label: 'Aprovadas' },
  { value: 'reprovada', label: 'Reprovadas' },
] as const

const colunas: DataColumn<RegistroHistorico>[] = [
  {
    accessorKey: 'descricao',
    header: 'Operação',
    cell: ({ row }) => (
      <div className="wrap-anywhere whitespace-normal">
        <TwoLineCell main={row.original.descricao} sub={row.original.tipo} />
      </div>
    ),
  },
  {
    accessorKey: 'valor',
    header: 'Valor',
    enableSorting: false,
    cell: ({ row }) => <Money value={row.original.valor} />,
  },
  {
    accessorKey: 'status',
    header: 'Decisão',
    cell: ({ row }) => {
      const { status } = row.original
      const aprovada = status === 'aprovada'
      return (
        <Badge tone={aprovada ? 'sucesso' : 'erro'} icon={aprovada ? Check : X}>
          {rotuloDecisao[status]}
        </Badge>
      )
    },
  },
  {
    accessorKey: 'decididaPor',
    header: 'Decidida por',
    cell: ({ row }) => (
      <span className="wrap-anywhere whitespace-normal">{row.original.decididaPor ?? '—'}</span>
    ),
  },
  {
    id: 'decididaEm',
    accessorFn: (item) => (item.decididaEm ? Date.parse(item.decididaEm) : undefined),
    header: 'Decidida em',
    cell: ({ row }) => {
      if (!row.original.decididaEm) return '—'
      const data = new Date(row.original.decididaEm)
      return (
        <time dateTime={row.original.decididaEm}>
          <TwoLineCell
            main={data.toLocaleDateString('pt-BR')}
            sub={data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          />
        </time>
      )
    },
  },
  {
    accessorKey: 'motivo',
    header: 'Motivo',
    cell: ({ row }) => (
      <span className="block max-w-xs wrap-anywhere whitespace-normal">
        {row.original.motivo ?? '—'}
      </span>
    ),
  },
]

interface HistoricoPageProps {
  conta: string
}

export function HistoricoPage({ conta }: HistoricoPageProps) {
  const consulta = useAprovacoes(conta)
  const ocultarValores = useHideValues()
  const [filtros, setFiltros] = useState(filtrosIniciais)
  const [rascunho, setRascunho] = useState(filtrosIniciais)
  const [aberto, setAberto] = useState(false)
  const registros = useMemo(
    () => filtrarHistorico(consulta.dados ?? [], filtros),
    [consulta.dados, filtros],
  )
  const temPeriodo = !!(filtros.inicio || filtros.fim)
  const quantidadeFiltros = Number(temPeriodo) + Number(filtros.decisao !== 'todas')
  const periodoInvertido = !!(rascunho.inicio && rascunho.fim && rascunho.fim < rascunho.inicio)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ListToolbar
        onDownload={() => baixarHistorico(registros, ocultarValores)}
        onReload={consulta.recarregar}
        onFilter={() => {
          setRascunho(filtros)
          setAberto(true)
        }}
        activeFilters={quantidadeFiltros}
      />
      <ConsultaEstado
        {...consulta}
        vazio={registros.length === 0}
        tituloVazio="Nenhuma decisão encontrada"
      >
        <DataTable
          caption="Histórico de aprovações"
          data={registros}
          columns={colunas}
          getRowId={idPendencia}
          getRowLabel={nomePendencia}
        />
      </ConsultaEstado>
      <FilterSheet
        open={aberto}
        onOpenChange={setAberto}
        defaultOpen={['periodo', 'decisao']}
        onApply={() => {
          setFiltros(rascunho)
          setAberto(false)
        }}
        onClear={() => {
          setFiltros(filtrosIniciais)
          setAberto(false)
        }}
        applyDisabled={periodoInvertido}
        sections={[
          {
            value: 'periodo',
            title: 'Período',
            content: (
              <div className="flex flex-col gap-4">
                <DateField
                  label="Início"
                  value={rascunho.inicio}
                  onChange={(inicio) => setRascunho({ ...rascunho, inicio })}
                />
                <DateField
                  label="Fim"
                  value={rascunho.fim}
                  min={rascunho.inicio}
                  error={periodoInvertido ? 'A data final vem antes da inicial.' : undefined}
                  onChange={(fim) => setRascunho({ ...rascunho, fim })}
                />
              </div>
            ),
          },
          {
            value: 'decisao',
            title: 'Decisão',
            content: (
              <RadioGroup
                label="Decisão"
                hideLabel
                options={[...opcoesDecisao]}
                value={rascunho.decisao}
                onValueChange={(value) => {
                  const opcao = opcoesDecisao.find((item) => item.value === value)
                  if (opcao) setRascunho({ ...rascunho, decisao: opcao.value })
                }}
              />
            ),
          },
        ]}
      />
    </div>
  )
}
