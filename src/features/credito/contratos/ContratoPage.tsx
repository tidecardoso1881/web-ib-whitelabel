import { parseISO } from 'date-fns'
import { ArrowRight, Lock } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { formatDate } from '@/components/data/dates'
import { Money } from '@/components/data/Money'
import { columnsFor } from '@/components/data/tableSetup'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { useRecurso } from '@/config/useRecurso'
import { servicos } from '@/servicos'
import type { ContratoCredito, ParcelaCredito } from '@/servicos/contratos/credito'
import { useConsulta, useSession } from '@/servicos/react'
import { assinaturasPath, contratosPath, creditoPath } from '../comum/routes'
import { AnteciparParcelasModal } from './AnteciparParcelasModal'
import { StatusContratoBadge } from './StatusContratoBadge'

interface ParcelaContrato extends ParcelaCredito {
  situacao: 'Paga' | 'A vencer' | 'Prevista' | 'Cancelada'
}

const col = columnsFor<ParcelaContrato>()
const colunas = col.columns([
  col.accessor('numero', { header: 'Parcela', enableSorting: false }),
  col.accessor('vencimento', {
    header: 'Vencimento',
    enableSorting: false,
    cell: ({ getValue }) => <time dateTime={getValue()}>{formatDate(parseISO(getValue()))}</time>,
  }),
  col.accessor('valor', {
    header: 'Valor',
    enableSorting: false,
    cell: ({ getValue }) => <Money value={getValue()} />,
  }),
  col.accessor('situacao', {
    header: 'Situação',
    enableSorting: false,
    cell: ({ getValue }) => (
      <Badge tone={getValue() === 'Paga' ? 'sucesso' : 'neutro'}>{getValue()}</Badge>
    ),
  }),
])

const situacoesRestantes: Record<ContratoCredito['status'], ParcelaContrato['situacao']> = {
  ativo: 'A vencer',
  liquidado: 'Paga',
  'aguardando-aprovacao': 'Prevista',
  'aguardando-assinaturas': 'Prevista',
  reprovado: 'Cancelada',
}

export function ContratoPage() {
  const { contratoId = '' } = useParams()
  const conta = useSession()?.accountId ?? ''
  const consulta = useConsulta(
    conta ? 'credito' : null,
    () => servicos.credito.obterContrato({ conta, contratoId }),
    [conta, contratoId],
  )
  const contrato = consulta.dados
  const titulo = contrato?.simulacao.nome ?? 'Detalhes do contrato'

  return (
    <AreaLayout
      title={titulo}
      crumbs={[
        { label: 'Início', to: '/banco' },
        { label: 'Crédito', to: creditoPath },
        { label: 'Contratos', to: contratosPath() },
        { label: titulo },
      ]}
    >
      <ConsultaEstado {...consulta}>
        {contrato && <DetalhesContrato key={`${conta}:${contrato.id}`} contrato={contrato} />}
      </ConsultaEstado>
    </AreaLayout>
  )
}

function DetalhesContrato({ contrato }: { contrato: ContratoCredito }) {
  const [aberto, setAberto] = useState(false)
  const { liberado } = useRecurso('credito.contratacao')
  const Icone = liberado ? ArrowRight : Lock
  const { status, saldoDevedor, parcelasPagas, proximaParcela, simulacao } = contrato
  const parcelas = useMemo<ParcelaContrato[]>(
    () =>
      simulacao.parcelas.map((parcela) => ({
        ...parcela,
        situacao: parcela.numero <= parcelasPagas ? 'Paga' : situacoesRestantes[status],
      })),
    [simulacao.parcelas, parcelasPagas, status],
  )

  return (
    <>
      <section
        aria-label="Resumo do contrato"
        className="flex flex-col gap-4 rounded-lg bg-surface p-4 shadow-card lg:p-6"
      >
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4 [&_dd]:text-body [&_dd]:text-content [&_dt]:text-detail [&_dt]:text-content-secondary">
          <div>
            <dt>Situação</dt>
            <dd>
              <StatusContratoBadge status={status} />
            </dd>
          </div>
          <div>
            <dt>Saldo devedor</dt>
            <dd>
              <Money value={saldoDevedor} />
            </dd>
          </div>
          <div>
            <dt>Parcelas pagas</dt>
            <dd>
              {parcelasPagas} de {simulacao.prazo}
            </dd>
          </div>
          <div>
            <dt>Próxima parcela</dt>
            <dd>
              {proximaParcela ? (
                <span className="flex flex-wrap gap-x-2">
                  <Money value={proximaParcela.valor} />
                  <time dateTime={proximaParcela.vencimento}>
                    {formatDate(parseISO(proximaParcela.vencimento))}
                  </time>
                </span>
              ) : (
                '—'
              )}
            </dd>
          </div>
        </dl>
        {status === 'aguardando-assinaturas' && (
          <Link
            to={assinaturasPath(contrato.id)}
            className="inline-flex w-fit items-center gap-2 rounded-md text-button text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            Ver assinaturas
            <Icone aria-hidden className="size-4" />
            {!liberado && <span className="sr-only"> (bloqueado na demonstração)</span>}
          </Link>
        )}
      </section>
      <section
        aria-labelledby="parcelas-contrato-titulo"
        className="flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-4 shadow-card lg:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="parcelas-contrato-titulo" className="text-subtitle text-content">
            Parcelas do contrato
          </h2>
          {status === 'ativo' && proximaParcela && (
            <Button variant="secondary" onClick={() => setAberto(true)}>
              Antecipar parcelas
            </Button>
          )}
        </div>
        <DataTable
          caption="Parcelas do contrato"
          data={parcelas}
          columns={colunas}
          getRowId={(parcela) => String(parcela.numero)}
          getRowLabel={(parcela) => `parcela ${parcela.numero}`}
          pageSize={12}
        />
      </section>
      {status === 'ativo' && proximaParcela && (
        <AnteciparParcelasModal contrato={contrato} aberto={aberto} onAlterarAbertura={setAberto} />
      )}
    </>
  )
}
