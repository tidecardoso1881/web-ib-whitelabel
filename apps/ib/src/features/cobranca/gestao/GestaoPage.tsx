import { CalendarClock, Download, Lock, Mail, ReceiptText, Repeat2, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Button } from '@/components/actions/Button'
import { IconButton } from '@/components/actions/IconButton'
import { Tabs } from '@/components/controls/Tabs'
import { DataTable } from '@/components/data/DataTable'
import { DateField } from '@/components/data/DateField'
import { FilterSheet } from '@/components/data/FilterSheet'
import { ListToolbar } from '@/components/data/ListToolbar'
import { Money } from '@/components/data/Money'
import { columnsFor } from '@/components/data/tableSetup'
import { Alert } from '@/components/feedback/Alert'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { EmptyState } from '@/components/feedback/EmptyState'
import { SearchField } from '@/components/fields/SearchField'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { useRecurso } from '@/config/useRecurso'
import { dataBoleto, dataIso } from '@/features/cobranca/comum/regrasBoleto'
import {
  boletoPath,
  cobrancaPath,
  gestaoPath,
  instrucoesPath,
} from '@/features/cobranca/comum/rotasCobranca'
import { StatusBoleto } from '@/features/cobranca/comum/StatusBoleto'
import type { Boleto } from '@/servicos/contratos/cobranca'
import { useConsulta, useSession } from '@/servicos/react'
import { ConfirmarAcaoBoleto, type PedidoAcaoGestao } from './ConfirmarAcaoBoleto'
import { DetalheBoleto } from './DetalheBoleto'
import {
  abas,
  acoesGestao,
  boletoAberto,
  boletoId,
  consultarGestao,
  maximoAcaoEmLote,
  rotuloBoleto,
  type AbaGestao,
} from './gestaoBoletos'

const titulo = 'Gestão de boletos'
const trilha = [
  { label: 'Início', to: '/banco' },
  { label: 'Cobrança', to: cobrancaPath },
  { label: titulo },
]

const coluna = columnsFor<Boleto>()
const colunas = coluna.columns([
  coluna.accessor('nossoNumero', { header: 'Nosso número', sortFn: 'alphanumeric' }),
  coluna.accessor((boleto) => boleto.pagador.nome, {
    id: 'pagador',
    header: 'Pagador',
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
  coluna.accessor('status', {
    header: 'Status',
    sortFn: 'text',
    cell: (item) => <StatusBoleto status={item.getValue()} />,
  }),
])

interface PeriodoVencimento {
  inicio?: Date
  fim?: Date
}

export function GestaoPage() {
  const conta = useSession()?.accountId
  return (
    <AreaLayout title={titulo} crumbs={trilha}>
      {conta ? (
        <GestaoDaConta key={conta} conta={conta} />
      ) : (
        <EmptyState title="Selecione uma conta para ver os boletos" />
      )}
    </AreaLayout>
  )
}

function GestaoDaConta({ conta }: { conta: string }) {
  const navigate = useNavigate()
  const { id } = useParams()
  const instrucoes = useRecurso('cobranca.instrucoes')
  const [aba, setAba] = useState<AbaGestao>('todos')
  const [busca, setBusca] = useState('')
  const [periodo, setPeriodo] = useState<PeriodoVencimento>({})
  const [rascunho, setRascunho] = useState<PeriodoVencimento>({})
  const [filtrando, setFiltrando] = useState(false)
  const [pedido, setPedido] = useState<PedidoAcaoGestao>()
  const [resultado, setResultado] = useState<{ id?: string; mensagem: string }>()
  const de = periodo.inicio && dataIso(periodo.inicio)
  const ate = periodo.fim && dataIso(periodo.fim)
  const criterio = busca.trim() || undefined
  const consulta = useConsulta(
    ['cobranca', conta],
    () => consultarGestao({ conta, busca: criterio, de, ate }),
    [conta, criterio, de, ate],
  )
  const itens = consulta.dados?.itens
  const visiveis = useMemo(
    () =>
      itens?.filter((boleto) => {
        if (aba === 'todos') return true
        if (aba === 'recorrencias') return boleto.tipo === 'recorrente'
        return boleto.status === aba
      }) ?? [],
    [itens, aba],
  )
  const periodoInvertido = !!(rascunho.inicio && rascunho.fim && rascunho.fim < rascunho.inicio)

  function abrirAcao(novo: PedidoAcaoGestao) {
    if (!novo.boletos.length) return
    setResultado(undefined)
    setPedido(novo)
  }

  const tabela = (
    <ConsultaEstado {...consulta} vazio={!visiveis.length} tituloVazio="Nenhum boleto encontrado">
      <DataTable
        caption="Boletos da conta"
        data={visiveis}
        columns={colunas}
        getRowId={boletoId}
        getRowLabel={rotuloBoleto}
        selectable
        pageSize={10}
        rowActions={(boleto) => (
          <IconButton
            variant="plain"
            icon={ReceiptText}
            label={`Abrir detalhes do ${rotuloBoleto(boleto)}`}
            onClick={() => {
              setResultado(undefined)
              void navigate(boletoPath(boleto.id))
            }}
          />
        )}
        bulkActions={(boletos, limparSelecao) => {
          const todosAbertos = boletos.every(boletoAberto)
          const excedeu = boletos.length > maximoAcaoEmLote
          const indisponivel = excedeu || !todosAbertos
          return (
            <>
              {excedeu && (
                <span className="text-detail text-content-secondary">
                  Selecione até {maximoAcaoEmLote} boletos para alterar ou enviar em lote.
                </span>
              )}
              <Button
                size="sm"
                variant="secondary"
                icon={Trash2}
                disabled={indisponivel}
                onClick={() => abrirAcao({ tipo: 'cancelar', boletos, limparSelecao })}
              >
                {acoesGestao.cancelar}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={CalendarClock}
                disabled={indisponivel}
                onClick={() => abrirAcao({ tipo: 'prorrogar', boletos, limparSelecao })}
              >
                {acoesGestao.prorrogar}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={Mail}
                disabled={excedeu}
                onClick={() => abrirAcao({ tipo: 'enviar-email', boletos, limparSelecao })}
              >
                {acoesGestao['enviar-email']}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={Download}
                onClick={() => abrirAcao({ tipo: 'exportar', boletos, limparSelecao })}
              >
                {acoesGestao.exportar}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={instrucoes.liberado ? Repeat2 : Lock}
                disabled={indisponivel}
                aria-label={instrucoes.liberado ? undefined : 'Trocar cedente (bloqueado)'}
                onClick={() =>
                  void navigate(`${instrucoesPath(boletos.map(boletoId))}&acao=trocar-cedente`)
                }
              >
                Trocar cedente
              </Button>
            </>
          )
        }}
      />
    </ConsultaEstado>
  )

  return (
    <>
      {resultado && !resultado.id && <Alert tone="sucesso" title={resultado.mensagem} />}
      <div
        data-tour="cobranca-gestao-lista"
        className="flex min-w-0 flex-col gap-5 rounded-lg bg-surface p-4 shadow-card lg:p-6"
      >
        <div data-tour="cobranca-gestao-filtros">
          <ListToolbar
            activeFilters={de || ate ? 1 : 0}
            onDownload={() => abrirAcao({ tipo: 'exportar', boletos: visiveis })}
            onReload={consulta.recarregar}
            onFilter={() => {
              setRascunho(periodo)
              setFiltrando(true)
            }}
          >
            <SearchField
              label="Buscar boletos"
              placeholder="Nosso número ou pagador"
              value={busca}
              onValueChange={setBusca}
              maxLength={100}
            />
          </ListToolbar>
        </div>
        {(de || ate) && (
          <p className="text-detail text-content-secondary">
            Vencimento {de && `de ${dataBoleto(de)}`}
            {de && ate && ' '}
            {ate && `até ${dataBoleto(ate)}`}
          </p>
        )}
        <Tabs
          label="Situação dos boletos"
          value={aba}
          onValueChange={(valor) => {
            const selecionada = abas.find((item) => item.value === valor)
            if (selecionada) setAba(selecionada.value)
          }}
          items={abas.map((item) => ({
            ...item,
            count: consulta.dados ? (consulta.dados.contagens[item.value] ?? 0) : undefined,
            content: item.value === aba ? tabela : null,
          }))}
        />
      </div>
      <FilterSheet
        open={filtrando}
        onOpenChange={setFiltrando}
        defaultOpen={['vencimento']}
        sections={[
          {
            value: 'vencimento',
            title: 'Período de vencimento',
            content: (
              <div className="grid grid-cols-2 gap-4">
                <DateField
                  label="Início"
                  value={rascunho.inicio}
                  max={rascunho.fim}
                  onChange={(inicio) => setRascunho({ ...rascunho, inicio })}
                />
                <DateField
                  label="Fim"
                  value={rascunho.fim}
                  min={rascunho.inicio}
                  error={periodoInvertido ? 'O fim vem antes do início.' : undefined}
                  onChange={(fim) => setRascunho({ ...rascunho, fim })}
                />
              </div>
            ),
          },
        ]}
        applyDisabled={periodoInvertido}
        onClear={() => setRascunho({})}
        onApply={() => {
          setPeriodo(rascunho)
          setFiltrando(false)
        }}
      />
      <DetalheBoleto
        conta={conta}
        id={id}
        mensagem={resultado?.id === id ? resultado?.mensagem : undefined}
        onFechar={() => {
          setResultado(undefined)
          void navigate(gestaoPath, { replace: true })
        }}
        onAcao={(tipo, boleto) => abrirAcao({ tipo, boletos: [boleto] })}
      />
      {pedido && (
        <ConfirmarAcaoBoleto
          conta={conta}
          pedido={pedido}
          onCancelar={() => setPedido(undefined)}
          onConcluir={(mensagem) => {
            setPedido(undefined)
            setResultado({ id, mensagem })
          }}
        />
      )}
    </>
  )
}
