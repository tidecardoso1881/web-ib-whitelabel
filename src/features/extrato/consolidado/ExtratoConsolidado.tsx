import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useState } from 'react'
import { ChipGroup } from '@/components/controls/ChipGroup'
import { DataTable } from '@/components/data/DataTable'
import { formatDate } from '@/components/data/dates'
import { Money } from '@/components/data/Money'
import { columnsFor } from '@/components/data/tableSetup'
import { EmptyState } from '@/components/feedback/EmptyState'
import type { Lancamento } from '@/servicos'
import {
  consolidarExtrato,
  dataConsolidado,
  type LinhaConsolidado,
  type UnidadeConsolidado,
} from './consolidarExtrato'
import { SaldoGrafico } from './SaldoGrafico'

interface ExtratoConsolidadoProps {
  itens: Lancamento[]
  saldosPorDia: ReadonlyMap<string, number>
  de: string
  ate: string
}

const opcoes = [
  { value: 'dia', label: 'Por dia' },
  { value: 'mes', label: 'Por mês' },
]

const col = columnsFor<LinhaConsolidado>()
const colunas = col.columns([
  col.accessor('periodo', {
    header: 'Período',
    enableSorting: false,
    cell: ({ getValue }) => {
      const periodo = getValue()
      const data = dataConsolidado(periodo)
      return periodo.length === 7
        ? format(data, "MMMM 'de' yyyy", { locale: ptBR })
        : formatDate(data)
    },
  }),
  col.accessor('entradas', {
    header: 'Entradas',
    enableSorting: false,
    cell: ({ getValue }) => <Money value={getValue()} />,
  }),
  col.accessor('saidas', {
    header: 'Saídas',
    enableSorting: false,
    cell: ({ getValue }) => <Money value={getValue()} />,
  }),
  col.accessor('saldo', {
    header: 'Saldo final',
    enableSorting: false,
    cell: ({ getValue }) => {
      const saldo = getValue()
      return saldo === undefined ? '—' : <Money value={saldo} />
    },
  }),
])

const periodoDaLinha = (linha: LinhaConsolidado) => linha.periodo

export function ExtratoConsolidado({ itens, saldosPorDia, de, ate }: ExtratoConsolidadoProps) {
  const [unidade, setUnidade] = useState<UnidadeConsolidado>('dia')
  const linhas = consolidarExtrato(itens, saldosPorDia, { de, ate, unidade })

  if (linhas.length === 0) {
    return <EmptyState kind="sem-resultado" title="Nenhuma movimentação efetivada" />
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <ChipGroup
        label="Agrupamento do consolidado"
        options={opcoes}
        value={unidade}
        onValueChange={(valor) => {
          if (valor === 'dia' || valor === 'mes') setUnidade(valor)
        }}
      />
      <SaldoGrafico linhas={linhas} />
      <DataTable
        key={`${unidade}-${linhas.length}`}
        caption={unidade === 'dia' ? 'Consolidado diário' : 'Consolidado mensal'}
        data={linhas}
        columns={colunas}
        getRowId={periodoDaLinha}
        getRowLabel={periodoDaLinha}
        pageSize={0}
      />
    </div>
  )
}
