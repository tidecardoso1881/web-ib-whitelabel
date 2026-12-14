import { Download } from 'lucide-react'
import { IconButton } from '@/components/actions/IconButton'
import { DataTable } from '@/components/data/DataTable'
import { useHideValues } from '@/components/data/hideValues'
import { Money } from '@/components/data/Money'
import { columnsFor, type DataColumn } from '@/components/data/tableSetup'
import { Badge, type BadgeTone } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { servicos } from '@/servicos'
import type { Lote } from '@/servicos/contratos/lotes'
import { useConsulta } from '@/servicos/react'
import { baixarRetorno, rotuloSituacaoLote } from './lote'

const tons: Record<Lote['situacao'], BadgeTone> = {
  'aguardando-aprovacao': 'atencao',
  processado: 'sucesso',
  reprovado: 'erro',
}
const coluna = columnsFor<Lote>()
const colunas: DataColumn<Lote>[] = [
  coluna.accessor('nomeArquivo', {
    header: 'Arquivo',
    cell: (item) => (
      <span className="block max-w-44 wrap-anywhere whitespace-normal">{item.getValue()}</span>
    ),
  }),
  coluna.accessor('enviadoEm', {
    header: 'Enviado em',
    cell: (item) =>
      new Date(item.getValue()).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
  }),
  coluna.accessor((item) => item.linhas.length, { id: 'quantidade', header: 'Pagamentos' }),
  coluna.accessor('valorTotal', {
    header: 'Valor total',
    enableSorting: false,
    cell: (item) => <Money value={item.getValue()} />,
  }),
  coluna.accessor('situacao', {
    header: 'Situação',
    cell: ({ row }) => (
      <div className="flex max-w-40 flex-col items-start gap-1 whitespace-normal">
        <Badge tone={tons[row.original.situacao]}>
          {rotuloSituacaoLote[row.original.situacao]}
        </Badge>
        {row.original.motivoReprovacao && (
          <span className="text-detail wrap-anywhere text-content-secondary">
            {row.original.motivoReprovacao}
          </span>
        )}
      </div>
    ),
  }),
]
const idLote = ({ id }: Lote) => id
const nomeLote = ({ nomeArquivo }: Lote) => nomeArquivo

export function LotesEnviados({ conta }: { conta: string }) {
  const consulta = useConsulta('aprovacoes', () => servicos.lotes.listar({ conta }), [conta])
  const ocultar = useHideValues()
  const lotes = consulta.dados ?? []

  return (
    <div className="min-w-0 rounded-lg bg-surface p-4 shadow-card lg:p-6">
      <ConsultaEstado {...consulta} vazio={lotes.length === 0} tituloVazio="Nenhum lote enviado">
        <DataTable
          caption="Lotes enviados"
          data={lotes}
          columns={colunas}
          getRowId={idLote}
          getRowLabel={nomeLote}
          rowActions={(lote) => (
            <IconButton
              variant="plain"
              icon={Download}
              label={`Baixar retorno de ${lote.nomeArquivo}`}
              onClick={() => baixarRetorno(lote, ocultar)}
            />
          )}
        />
      </ConsultaEstado>
    </div>
  )
}
