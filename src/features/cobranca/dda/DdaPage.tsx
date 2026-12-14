import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { useHideValues } from '@/components/data/hideValues'
import { ListToolbar } from '@/components/data/ListToolbar'
import { formatBRL, Money } from '@/components/data/Money'
import { columnsFor } from '@/components/data/tableSetup'
import { Alert } from '@/components/feedback/Alert'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { SearchField } from '@/components/fields/SearchField'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { TokenDialog } from '@/components/security/TokenDialog'
import { dataBoleto } from '@/features/cobranca/comum/regrasBoleto'
import { cobrancaPath } from '@/features/cobranca/comum/rotasCobranca'
import { PIX_TOKEN_RECUSADO } from '@/features/pix/components/PixAuthorize'
import { comprovanteTransferenciaPath } from '@/features/transferencias/comum/rotas'
import { assinar, ErroServico, servicos } from '@/servicos'
import type { BoletoDda } from '@/servicos/contratos/dda'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'
import { baixarTabelaDda } from './baixarTabelaDda'
import { DdaFiltros } from './DdaFiltros'
import { DdaResumo } from './DdaResumo'
import {
  filtrarBoletosDda,
  idBoletoDda,
  podePagarDda,
  rotuloBoletoDda,
  situacoesDda,
  valorBoletosDda,
  type FiltrosDda,
} from './dda'

const trilha = [
  { label: 'Início', to: '/banco' },
  { label: 'Cobrança', to: cobrancaPath },
  { label: 'DDA' },
]

const coluna = columnsFor<BoletoDda>()
const colunas = coluna.columns([
  coluna.accessor('beneficiario', {
    header: 'Beneficiário',
    sortFn: 'text',
    cell: (item) => (
      <span className="block max-w-48 wrap-anywhere whitespace-normal">{item.getValue()}</span>
    ),
  }),
  coluna.accessor('vencimento', {
    header: 'Vencimento',
    sortFn: 'text',
    cell: (item) => dataBoleto(item.getValue()),
  }),
  coluna.accessor('valor', {
    header: 'Valor',
    sortFn: 'basic',
    cell: (item) => <Money value={item.getValue()} />,
  }),
  coluna.accessor('situacao', {
    header: 'Situação',
    sortFn: 'text',
    cell: (item) => {
      const situacao = situacoesDda.find(({ value }) => value === item.getValue())
      return <Badge tone={situacao?.tone}>{situacao?.label}</Badge>
    },
  }),
])

const classeComprovante =
  'rounded-sm text-brand-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-line-focus'

export function DdaPage() {
  const conta = useSession()?.accountId
  return (
    <AreaLayout title="DDA" subtitle="Boletos emitidos para a sua empresa" crumbs={trilha}>
      {conta ? (
        <DdaDaConta key={conta} conta={conta} />
      ) : (
        <EmptyState title="Selecione uma conta para ver os boletos" />
      )}
    </AreaLayout>
  )
}

function DdaDaConta({ conta }: { conta: string }) {
  const { dados, carregando, erro, recarregar } = useConsulta(
    ['dda', conta],
    () => servicos.dda.listar({ conta }),
    [conta],
  )
  useEffect(() => {
    const sairAprovacoes = assinar('aprovacoes', recarregar)
    const sairLancamentos = assinar('lancamentos', recarregar)
    return () => {
      sairAprovacoes()
      sairLancamentos()
    }
  }, [recarregar])

  const pagamento = useMutacao(servicos.dda.pagar)
  const valoresOcultos = useHideValues()
  const [filtros, setFiltros] = useState<FiltrosDda>({})
  const [rascunho, setRascunho] = useState<FiltrosDda>({})
  const [filtrando, setFiltrando] = useState(false)
  const [busca, setBusca] = useState('')
  const [emLote, setEmLote] = useState(false)
  const [pedido, setPedido] = useState<BoletoDda[]>()
  const [resultado, setResultado] = useState<BoletoDda[]>()
  const [erroPagamento, setErroPagamento] = useState<string>()
  const emPagamento = useRef(false)
  const aviso = useRef<HTMLDivElement>(null)

  const visiveis = useMemo(
    () => filtrarBoletosDda(dados ?? [], filtros, busca),
    [dados, filtros, busca],
  )
  const pagaveis = useMemo(() => visiveis.filter(podePagarDda), [visiveis])
  const itensDaTabela = emLote ? pagaveis : visiveis
  const ativos = Number(!!(filtros.inicio || filtros.fim)) + Number(!!filtros.situacao)

  useEffect(() => {
    if (!resultado) return
    const frame = requestAnimationFrame(() => aviso.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [resultado])

  function abrirPagamento(boletos: BoletoDda[]) {
    setErroPagamento(undefined)
    setPedido(boletos)
  }

  async function confirmar(codigo: string) {
    if (!pedido || emPagamento.current) return
    if (codigo === PIX_TOKEN_RECUSADO) {
      setErroPagamento('Token inválido ou expirado. Gere um novo código no aplicativo.')
      return
    }
    emPagamento.current = true
    setErroPagamento(undefined)
    try {
      const boletos = await pagamento.executar({ conta, ids: pedido.map(idBoletoDda) })
      setPedido(undefined)
      setEmLote(false)
      setResultado(boletos)
      recarregar()
    } catch (causa) {
      if (valoresOcultos && causa instanceof ErroServico && causa.codigo === 'limite') {
        setErroPagamento('Saldo insuficiente: o saldo da conta não cobre o pagamento.')
      } else {
        setErroPagamento(causa instanceof Error ? causa.message : 'Tente de novo.')
      }
    } finally {
      emPagamento.current = false
    }
  }

  const confirmacao = pedido && (
    <TokenDialog
      open
      title={
        pagamento.executando
          ? 'Processando pagamento'
          : valoresOcultos
            ? 'Autenticação do pagamento (total oculto)'
            : `Autenticação do pagamento de ${formatBRL(valorBoletosDda(pedido))}`
      }
      error={erroPagamento}
      onOpenChange={(open) => {
        if (!open && !emPagamento.current) setPedido(undefined)
      }}
      onConfirm={(codigo) => void confirmar(codigo)}
    />
  )

  return (
    <>
      {resultado && (
        <div ref={aviso} tabIndex={-1}>
          <ResultadoDda boletos={resultado} fechar={() => setResultado(undefined)} />
        </div>
      )}
      <ConsultaEstado carregando={carregando} erro={erro} recarregar={recarregar}>
        {dados && <DdaResumo boletos={dados} />}
        <div className="flex min-w-0 flex-col gap-5 rounded-lg bg-surface p-4 shadow-card lg:p-6">
          <ListToolbar
            activeFilters={ativos}
            onDownload={() => baixarTabelaDda(itensDaTabela, valoresOcultos)}
            onReload={recarregar}
            onFilter={() => {
              setRascunho(filtros)
              setFiltrando(true)
            }}
          >
            <div className="flex flex-wrap items-center gap-3">
              <SearchField
                label="Buscar beneficiário"
                placeholder="Buscar beneficiário"
                value={busca}
                onValueChange={(valor) => {
                  setBusca(valor)
                  setEmLote(false)
                }}
                maxLength={100}
              />
              <Button
                size="sm"
                variant="secondary"
                aria-pressed={emLote}
                disabled={!emLote && !pagaveis.length}
                onClick={() => setEmLote(!emLote)}
              >
                Pagar em lote
              </Button>
            </div>
          </ListToolbar>
          {itensDaTabela.length ? (
            <DataTable
              key={emLote ? 'pagaveis' : 'todos'}
              caption="Boletos do DDA"
              data={itensDaTabela}
              columns={colunas}
              getRowId={idBoletoDda}
              getRowLabel={rotuloBoletoDda}
              pageSize={0}
              selectable={emLote}
              rowActions={
                emLote
                  ? undefined
                  : (boleto) => (
                      <AcaoBoletoDda boleto={boleto} pagar={() => abrirPagamento([boleto])} />
                    )
              }
              bulkActions={(selecionados) => (
                <>
                  <span className="text-body">
                    Total selecionado <Money value={valorBoletosDda(selecionados)} />
                  </span>
                  <Button size="sm" onClick={() => abrirPagamento(selecionados)}>
                    Pagar selecionados
                  </Button>
                </>
              )}
            />
          ) : (
            <EmptyState title="Nenhum boleto encontrado" />
          )}
        </div>
      </ConsultaEstado>
      <DdaFiltros
        aberto={filtrando}
        fechar={() => setFiltrando(false)}
        aplicar={() => {
          setFiltros(rascunho)
          setFiltrando(false)
          setEmLote(false)
        }}
        filtros={rascunho}
        alterar={setRascunho}
      />
      {confirmacao}
    </>
  )
}

function AcaoBoletoDda({ boleto, pagar }: { boleto: BoletoDda; pagar: () => void }) {
  if (podePagarDda(boleto)) {
    return (
      <Button
        size="sm"
        variant="secondary"
        aria-label={`Pagar ${rotuloBoletoDda(boleto)}`}
        onClick={pagar}
      >
        Pagar
      </Button>
    )
  }
  return <ComprovanteDda boleto={boleto} />
}

function ComprovanteDda({ boleto }: { boleto: BoletoDda }) {
  if (!boleto.lancamentoId) return null
  return (
    <Link
      className={classeComprovante}
      to={comprovanteTransferenciaPath(boleto.lancamentoId)}
      aria-label={`Ver comprovante de ${boleto.beneficiario}`}
    >
      Ver comprovante
    </Link>
  )
}

function ResultadoDda({ boletos, fechar }: { boletos: BoletoDda[]; fechar: () => void }) {
  const pagos = boletos.filter((boleto) => boleto.situacao === 'pago')
  const aguardando = boletos.filter((boleto) => boleto.situacao === 'em-aprovacao')
  return (
    <Alert
      tone={aguardando.length ? 'info' : 'sucesso'}
      title={pagos.length ? 'Pagamento concluído' : 'Enviado para Aprovações'}
      onClose={fechar}
    >
      {!!aguardando.length && (
        <p>
          {aguardando.length === 1
            ? '1 boleto aguarda aprovação.'
            : `${aguardando.length} boletos aguardam aprovação.`}
        </p>
      )}
      {pagos.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {pagos.map((boleto) => (
            <li key={boleto.id}>
              <ComprovanteDda boleto={boleto} />
            </li>
          ))}
        </ul>
      )}
    </Alert>
  )
}
