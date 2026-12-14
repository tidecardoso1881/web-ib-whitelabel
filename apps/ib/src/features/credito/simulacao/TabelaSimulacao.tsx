import { format, parseISO } from 'date-fns'
import { DataTable } from '@/components/data/DataTable'
import { Money } from '@/components/data/Money'
import type { DataColumn } from '@/components/data/tableSetup'
import type { ParcelaCredito } from '@/servicos/contratos/credito'

const colunas: DataColumn<ParcelaCredito>[] = [
  { accessorKey: 'numero', header: 'Parcela', enableSorting: false },
  {
    accessorKey: 'vencimento',
    header: 'Vencimento',
    cell: ({ row }) => format(parseISO(row.original.vencimento), 'dd/MM/yyyy'),
    enableSorting: false,
  },
  {
    accessorKey: 'valor',
    header: 'Valor',
    cell: ({ row }) => <Money value={row.original.valor} />,
    enableSorting: false,
  },
  {
    accessorKey: 'juros',
    header: 'Juros',
    cell: ({ row }) => <Money value={row.original.juros} />,
    enableSorting: false,
  },
  {
    accessorKey: 'amortizacao',
    header: 'Amortização',
    cell: ({ row }) => <Money value={row.original.amortizacao} />,
    enableSorting: false,
  },
  {
    accessorKey: 'saldo',
    header: 'Saldo devedor',
    cell: ({ row }) => <Money value={row.original.saldo} />,
    enableSorting: false,
  },
]

interface TabelaSimulacaoProps {
  parcelas: ParcelaCredito[]
}

export function TabelaSimulacao({ parcelas }: TabelaSimulacaoProps) {
  return (
    <DataTable
      caption="Tabela de amortização"
      data={parcelas}
      columns={colunas}
      getRowId={(parcela) => String(parcela.numero)}
      getRowLabel={(parcela) => `Parcela ${parcela.numero}`}
      pageSize={0}
    />
  )
}
