import { parseISO } from 'date-fns'
import { ChevronRight, Lock } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Tabs } from '@/components/controls/Tabs'
import { DataTable } from '@/components/data/DataTable'
import { formatDate } from '@/components/data/dates'
import { TwoLineCell } from '@/components/data/ListToolbar'
import { Money } from '@/components/data/Money'
import { columnsFor } from '@/components/data/tableSetup'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { SearchField } from '@/components/fields/SearchField'
import { useRecurso } from '@/config/useRecurso'
import { servicos } from '@/servicos'
import type { ContratoCredito } from '@/servicos/contratos/credito'
import { useConsulta, useSession } from '@/servicos/react'
import { CreditoLayout } from '../comum/CreditoLayout'
import { contratoPath } from '../comum/routes'
import { StatusContratoBadge } from './StatusContratoBadge'

const abas = [
  { value: 'ativos', label: 'Ativos' },
  { value: 'liquidados', label: 'Liquidados' },
] as const

const col = columnsFor<ContratoCredito>()
const colunas = col.columns([
  col.accessor((contrato) => contrato.simulacao.nome, {
    id: 'produto',
    header: 'Contrato',
    enableSorting: false,
    cell: ({ getValue, row }) => (
      <div className="flex flex-col items-start gap-1 py-2">
        <span className="font-semibold wrap-anywhere whitespace-normal">{getValue()}</span>
        <StatusContratoBadge status={row.original.status} />
      </div>
    ),
  }),
  col.accessor('saldoDevedor', {
    header: 'Saldo devedor',
    enableSorting: false,
    cell: ({ getValue }) => <Money value={getValue()} />,
  }),
  col.accessor('parcelasPagas', {
    header: 'Parcelas pagas',
    enableSorting: false,
    cell: ({ getValue, row }) => `${getValue()} de ${row.original.simulacao.prazo}`,
  }),
  col.accessor('proximaParcela', {
    header: 'Próxima parcela',
    enableSorting: false,
    cell: ({ getValue }) => {
      const parcela = getValue()
      return parcela ? (
        <TwoLineCell
          main={<Money value={parcela.valor} />}
          sub={
            <time dateTime={parcela.vencimento}>{formatDate(parseISO(parcela.vencimento))}</time>
          }
        />
      ) : (
        '—'
      )
    },
  }),
])

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()
}

export function ContratosPage() {
  const conta = useSession()?.accountId ?? ''
  const { liberado } = useRecurso('credito.contratos')
  const [status, setStatus] = useState<(typeof abas)[number]['value']>('ativos')
  const [busca, setBusca] = useState('')
  const consulta = useConsulta(
    conta ? 'credito' : null,
    () => servicos.credito.listarContratos({ conta, status }),
    [conta, status],
  )
  const termo = normalizar(busca)
  const contratos = (consulta.dados ?? []).filter(({ simulacao }) =>
    normalizar(simulacao.nome).includes(termo),
  )
  const Icone = liberado ? ChevronRight : Lock

  return (
    <CreditoLayout titulo="Contratos de crédito">
      <div className="flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-4 shadow-card lg:p-6">
        <SearchField
          label="Buscar contrato por produto"
          placeholder="Buscar por produto"
          value={busca}
          onValueChange={setBusca}
          maxLength={80}
          className="w-full max-w-sm"
        />
        <Tabs
          label="Situação dos contratos"
          value={status}
          onValueChange={(value) => {
            const aba = abas.find((item) => item.value === value)
            if (aba) setStatus(aba.value)
          }}
          items={abas.map((aba) => ({
            ...aba,
            content: aba.value === status && (
              <ConsultaEstado
                {...consulta}
                vazio={contratos.length === 0}
                tituloVazio={termo ? 'Nenhum contrato encontrado' : 'Nenhum contrato nesta aba'}
              >
                <DataTable
                  caption={status === 'ativos' ? 'Contratos ativos' : 'Contratos liquidados'}
                  data={contratos}
                  columns={colunas}
                  getRowId={(contrato) => contrato.id}
                  getRowLabel={(contrato) => contrato.simulacao.nome}
                  pageSize={10}
                  rowActions={(contrato) => (
                    <Link
                      to={contratoPath(contrato.id)}
                      aria-label={`Ver contrato de ${contrato.simulacao.nome}${liberado ? '' : ' (bloqueado na demonstração)'}`}
                      className="inline-flex size-8 items-center justify-center rounded-md text-brand-primary hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
                    >
                      <Icone aria-hidden className="size-5" />
                    </Link>
                  )}
                />
              </ConsultaEstado>
            ),
          }))}
        />
      </div>
    </CreditoLayout>
  )
}
