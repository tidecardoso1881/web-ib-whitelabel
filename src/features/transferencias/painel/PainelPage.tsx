import { ArrowLeftRight, Barcode, ContactRound, FileSpreadsheet, Send } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/actions/Button'
import type { Shortcut } from '@/components/actions/ShortcutStrip'
import { RadioGroup } from '@/components/controls/RadioGroup'
import { DataTable } from '@/components/data/DataTable'
import { FilterSheet } from '@/components/data/FilterSheet'
import { ListToolbar, TwoLineCell } from '@/components/data/ListToolbar'
import { Money } from '@/components/data/Money'
import { formatDate } from '@/components/data/dates'
import { useHideValues } from '@/components/data/hideValues'
import { columnsFor } from '@/components/data/tableSetup'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { useConsulta, useSession } from '@/servicos/react'
import { useNavigate } from 'react-router'
import { comprovanteTransferenciaPath, transferenciaPath, transferenciasArea } from '../comum/rotas'
import {
  consultarLancamentos,
  consultarPendencias,
  csvDasOperacoes,
  dataDaOperacao,
  operacoesPendentes,
  semanaDoPainel,
  situacoes,
  ultimasOperacoes,
  type OperacaoPainel,
} from './painel'

const atalhos: Shortcut[] = [
  { id: 'ted', label: 'TED', icon: Send, to: transferenciaPath('ted') },
  { id: 'tef', label: 'TEF', icon: ArrowLeftRight, to: transferenciaPath('tef') },
  { id: 'pagar', label: 'Pagar boleto', icon: Barcode, to: transferenciaPath('pagar') },
  {
    id: 'planilha',
    label: 'Transferir por planilha',
    icon: FileSpreadsheet,
    to: transferenciaPath('planilha'),
  },
  {
    id: 'favorecidos',
    label: 'Favorecidos',
    icon: ContactRound,
    to: transferenciaPath('favorecidos'),
  },
]

const filtros = [
  { value: 'todas', label: 'Todas' },
  { value: 'realizada', label: 'Realizadas' },
  { value: 'agendada', label: 'Agendadas' },
  { value: 'pendente', label: 'Aguardando aprovação' },
] as const
type Filtro = (typeof filtros)[number]['value']

const coluna = columnsFor<OperacaoPainel>()
const colunas = [
  coluna.accessor((item) => dataDaOperacao(item.data), {
    id: 'data',
    header: 'Data',
    cell: ({ getValue }) => formatDate(getValue()),
    sortFn: 'datetime',
  }),
  coluna.accessor('contraparte', {
    header: 'Operação',
    cell: ({ getValue, row }) => (
      <span className="block whitespace-normal">
        <TwoLineCell main={getValue()} sub={row.original.tipo} />
      </span>
    ),
  }),
  coluna.accessor('canal', { header: 'Canal' }),
  coluna.accessor('situacao', {
    header: 'Situação',
    enableSorting: false,
    cell: ({ getValue }) => {
      const { label, tone } = situacoes[getValue()]
      return <Badge tone={tone}>{label}</Badge>
    },
  }),
  coluna.accessor('valor', {
    header: 'Valor',
    enableSorting: false,
    cell: ({ getValue }) => <Money value={getValue()} />,
  }),
]

const idOperacao = (operacao: OperacaoPainel) => operacao.id
const nomeOperacao = (operacao: OperacaoPainel) => operacao.contraparte

export function PainelPage() {
  const conta = useSession()?.accountId
  const navigate = useNavigate()
  const ocultarValores = useHideValues()
  const tituloResumo = useId()
  const tituloLista = useId()
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [rascunho, setRascunho] = useState<Filtro>('todas')
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
  const [semana, setSemana] = useState(() => semanaDoPainel(new Date()))
  const lancamentos = useConsulta(
    conta ? ['lancamentos', conta] : null,
    () => consultarLancamentos(conta ?? '', semana),
    [conta, semana.de, semana.ate],
  )
  const pendencias = useConsulta(
    conta ? ['aprovacoes', conta] : null,
    () => consultarPendencias(conta ?? ''),
    [conta],
  )
  const recarregar = () => {
    setSemana(semanaDoPainel(new Date()))
    lancamentos.recarregar()
    pendencias.recarregar()
  }
  const erro = lancamentos.erro ?? pendencias.erro
  const carregando = !erro && (lancamentos.carregando || pendencias.carregando)
  const dados = lancamentos.dados
  const pendentes = operacoesPendentes(pendencias.dados ?? [], semana)
  const operacoes = ultimasOperacoes([...(dados?.operacoes ?? []), ...pendentes.operacoes], filtro)

  function baixarTabela() {
    const csv = csvDasOperacoes(operacoes, ocultarValores)
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'transferencias-e-pagamentos.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <AreaLayout
      title={transferenciasArea.label}
      crumbs={[{ label: 'Início', to: '/banco' }, { label: transferenciasArea.label }]}
      subtitle="Acompanhe suas transferências e pagamentos."
      shortcuts={{
        label: 'Atalhos de transferências e pagamentos',
        storageKey: 'ib:atalhos:transferencias',
        items: atalhos,
      }}
    >
      <ConsultaEstado
        carregando={carregando}
        erro={erro}
        recarregar={recarregar}
        vazio={!dados}
        tituloVazio="Selecione uma conta para ver suas transferências"
      >
        <section aria-labelledby={tituloResumo} className="flex flex-col gap-3">
          <h2 id={tituloResumo} className="text-title text-content">
            Resumo da semana
          </h2>
          <p className="text-detail text-content-secondary">
            {formatDate(dataDaOperacao(semana.de))} a {formatDate(dataDaOperacao(semana.ate))}
          </p>
          <dl className="grid gap-3 sm:grid-cols-3">
            {[
              { rotulo: 'Enviado', valor: dados?.enviado ?? 0 },
              { rotulo: 'Agendado', valor: dados?.agendado ?? 0 },
              { rotulo: 'Aguardando aprovação', valor: pendentes.valor },
            ].map(({ rotulo, valor }) => (
              <div key={rotulo} className="flex min-w-0 flex-col gap-2 rounded-lg bg-surface p-4">
                <dt className="text-detail text-content-secondary">{rotulo}</dt>
                <dd className="text-title font-bold break-words text-content">
                  <Money value={valor} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section
          aria-labelledby={tituloLista}
          className="flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-4"
        >
          <h2 id={tituloLista} className="text-title text-content">
            Últimas transferências e pagamentos
          </h2>
          <ListToolbar
            activeFilters={filtro === 'todas' ? 0 : 1}
            onDownload={baixarTabela}
            onReload={recarregar}
            onFilter={() => {
              setRascunho(filtro)
              setFiltrosAbertos(true)
            }}
          >
            {filtro !== 'todas' && (
              <Badge>{filtros.find((opcao) => opcao.value === filtro)?.label}</Badge>
            )}
          </ListToolbar>
          <ConsultaEstado
            carregando={false}
            erro={null}
            recarregar={recarregar}
            vazio={!operacoes.length}
            tituloVazio="Nenhuma transferência ou pagamento"
          >
            <DataTable
              key={`${conta}-${filtro}`}
              caption="Transferências e pagamentos"
              data={operacoes}
              columns={colunas}
              getRowId={idOperacao}
              getRowLabel={nomeOperacao}
              pageSize={10}
              rowActions={(operacao) =>
                operacao.situacao === 'realizada' ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Ver comprovante de ${operacao.contraparte}`}
                    onClick={() => navigate(comprovanteTransferenciaPath(operacao.id))}
                  >
                    Ver comprovante
                  </Button>
                ) : null
              }
            />
          </ConsultaEstado>
        </section>
        <FilterSheet
          open={filtrosAbertos}
          onOpenChange={setFiltrosAbertos}
          defaultOpen={['situacao']}
          sections={[
            {
              value: 'situacao',
              title: 'Situação',
              content: (
                <RadioGroup
                  label="Situação"
                  hideLabel
                  options={[...filtros]}
                  value={rascunho}
                  onValueChange={(valor) => {
                    const opcao = filtros.find((item) => item.value === valor)
                    if (opcao) setRascunho(opcao.value)
                  }}
                />
              ),
            },
          ]}
          onClear={() => setRascunho('todas')}
          onApply={() => {
            setFiltro(rascunho)
            setFiltrosAbertos(false)
          }}
        />
      </ConsultaEstado>
    </AreaLayout>
  )
}
