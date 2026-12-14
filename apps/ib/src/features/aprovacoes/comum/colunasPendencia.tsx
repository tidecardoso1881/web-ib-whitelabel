import { Money } from '@/components/data/Money'
import type { DataColumn } from '@/components/data/tableSetup'
import type { Pendencia } from '@/servicos/contratos/aprovacoes'

export const colunasPendencia: DataColumn<Pendencia>[] = [
  { accessorKey: 'tipo', header: 'Tipo' },
  {
    accessorKey: 'descricao',
    header: 'Descrição',
    cell: ({ row }) => (
      <span className="block max-w-xs break-words whitespace-normal">{row.original.descricao}</span>
    ),
  },
  {
    accessorKey: 'valor',
    header: 'Valor',
    enableSorting: false,
    cell: ({ row }) => <Money value={row.original.valor} />,
  },
  { accessorKey: 'criadaPor', header: 'Criada por' },
  {
    accessorKey: 'criadaEm',
    header: 'Criada em',
    cell: ({ row }) => new Date(row.original.criadaEm).toLocaleDateString('pt-BR'),
  },
]

export const idPendencia = (pendencia: Pendencia) => pendencia.id
export const nomePendencia = (pendencia: Pendencia) => pendencia.descricao
