import { FileUp, Send, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { Money } from '@/components/data/Money'
import { columnsFor, type DataColumn } from '@/components/data/tableSetup'
import { Alert } from '@/components/feedback/Alert'
import { Badge } from '@/components/feedback/Badge'
import { EmptyState } from '@/components/feedback/EmptyState'
import type { LinhaPlanilha } from '../importar/planilha'
import { EditorLinhaPlanilha } from './EditorLinhaPlanilha'
import { dataDaLinha, pagamentosValidos, somarPagamentos } from './lote'

const coluna = columnsFor<LinhaPlanilha>()
const colunas: DataColumn<LinhaPlanilha>[] = [
  coluna.accessor('numero', { header: 'Linha' }),
  coluna.accessor((linha) => linha.campos.nome, {
    id: 'nome',
    header: 'Nome',
    cell: (item) => (
      <span className="block max-w-44 wrap-anywhere whitespace-normal">
        {item.getValue() || '—'}
      </span>
    ),
  }),
  coluna.accessor((linha) => linha.pagamento?.tipo ?? linha.campos.tipo, {
    id: 'tipo',
    header: 'Tipo',
    cell: (item) => (
      <span className="block max-w-28 wrap-anywhere whitespace-normal">
        {item.getValue() || '—'}
      </span>
    ),
  }),
  coluna.accessor((linha) => linha.pagamento?.data, {
    id: 'data',
    header: 'Data',
    cell: ({ row }) => (row.original.pagamento ? dataDaLinha(row.original.pagamento.data) : '—'),
  }),
  coluna.accessor((linha) => linha.pagamento?.valor, {
    id: 'valor',
    header: 'Valor',
    enableSorting: false,
    cell: ({ row }) =>
      row.original.pagamento ? <Money value={row.original.pagamento.valor} /> : '—',
  }),
  coluna.display({
    id: 'situacao',
    header: 'Situação',
    cell: ({ row }) =>
      row.original.pagamento ? (
        <Badge tone="sucesso">Válida</Badge>
      ) : (
        <div className="flex max-w-56 flex-col items-start gap-1 whitespace-normal">
          <Badge tone="erro">Com erro</Badge>
          <ul className="flex flex-col gap-1 text-detail text-content-secondary">
            {row.original.erros.map((erro) => (
              <li key={erro}>{erro}</li>
            ))}
          </ul>
        </div>
      ),
  }),
]

const idLinha = ({ numero }: LinhaPlanilha) => String(numero)
const rotuloLinha = ({ numero }: LinhaPlanilha) => `linha ${numero}`

interface RevisaoPlanilhaProps {
  nomeArquivo: string
  linhas: LinhaPlanilha[]
  enviando: boolean
  erroEnvio?: string
  onLinhas: (linhas: LinhaPlanilha[]) => void
  onEnviar: () => void
  onRecomecar: () => void
}

export function RevisaoPlanilha({
  nomeArquivo,
  linhas,
  enviando,
  erroEnvio,
  onLinhas,
  onEnviar,
  onRecomecar,
}: RevisaoPlanilhaProps) {
  const cabecalho = useRef<HTMLHeadingElement>(null)
  const pagamentos = pagamentosValidos(linhas)
  const erros = linhas.length - pagamentos.length
  const total = somarPagamentos(pagamentos)

  function removerInvalidas() {
    onLinhas(linhas.filter((linha) => linha.pagamento))
    requestAnimationFrame(() => cabecalho.current?.focus())
  }

  return (
    <section
      aria-labelledby="revisao-planilha"
      className="grid min-w-0 gap-5 rounded-lg bg-surface p-4 shadow-card lg:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="revisao-planilha"
            ref={cabecalho}
            tabIndex={-1}
            className="text-title text-content focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            Revisar planilha
          </h2>
          <p className="text-detail wrap-anywhere text-content-secondary">{nomeArquivo}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={FileUp}
          onClick={onRecomecar}
          disabled={enviando}
        >
          Importar outro arquivo
        </Button>
      </div>
      <dl
        aria-label="Resumo da planilha"
        aria-live="polite"
        className="grid grid-cols-2 gap-4 rounded-md bg-surface-raised p-4 text-body lg:grid-cols-4"
      >
        <div>
          <dt className="text-detail text-content-secondary">Total de linhas</dt>
          <dd className="font-semibold">{linhas.length}</dd>
        </div>
        <div>
          <dt className="text-detail text-content-secondary">Linhas válidas</dt>
          <dd className="font-semibold">{pagamentos.length}</dd>
        </div>
        <div>
          <dt className="text-detail text-content-secondary">Linhas com erro</dt>
          <dd className="font-semibold">{erros}</dd>
        </div>
        <div>
          <dt className="text-detail text-content-secondary">Valor total válido</dt>
          <dd className="font-semibold">
            <Money value={total} />
          </dd>
        </div>
      </dl>
      {erros > 0 && (
        <Alert
          tone="atencao"
          title="Abra os detalhes da linha para corrigir"
          action={
            <Button
              variant="secondary"
              size="sm"
              icon={Trash2}
              disabled={enviando}
              onClick={removerInvalidas}
            >
              Remover linhas com erro
            </Button>
          }
        />
      )}
      {linhas.length > 0 ? (
        <DataTable
          caption="Linhas da planilha"
          data={linhas}
          columns={colunas}
          getRowId={idLinha}
          getRowLabel={rotuloLinha}
          renderDetail={(linha) => (
            <EditorLinhaPlanilha
              linha={linha}
              disabled={enviando}
              onSalvar={(corrigida) =>
                onLinhas(
                  linhas.map((atual) => (atual.numero === corrigida.numero ? corrigida : atual)),
                )
              }
            />
          )}
        />
      ) : (
        <EmptyState title="Nenhuma linha para enviar" />
      )}
      {erroEnvio && (
        <Alert tone="erro" title="Não foi possível enviar o lote">
          {erroEnvio}
        </Alert>
      )}
      <div className="flex justify-end">
        <Button
          icon={Send}
          disabled={erros > 0 || pagamentos.length === 0}
          loading={enviando}
          onClick={onEnviar}
        >
          Enviar para aprovação
        </Button>
      </div>
    </section>
  )
}
