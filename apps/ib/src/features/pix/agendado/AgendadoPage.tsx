import { servicos } from '@/servicos'
import { useMutacao } from '@/servicos/react'
import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import { CalendarPlus, Eye } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Button } from '@ib/ui/actions/Button'
import { Tabs } from '@ib/ui/controls/Tabs'
import { DataTable } from '@ib/ui/data/DataTable'
import { Money } from '@ib/ui/data/Money'
import { columnsFor } from '@ib/ui/data/tableSetup'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import { useToast } from '@ib/ui/feedback/toastContext'
import type { PixAgendamento } from '@ib/contratos/pix'
import { PixPageHeader } from '../components/PixPageHeader'
import { usePixAuthorize } from '../components/PixAuthorize'
import { CHAVE_LABEL } from '../lib/chave'
import { PIX_FEATURES } from '../routes'
import { usePixConta } from '../usePixConta'
import {
  PERIODO_DIAS,
  RECORRENCIA_LABEL,
  ativos,
  atualizarAgendamento,
  cancelados,
  diaBR,
  pularEnvio,
  resumoAgenda,
} from './agenda'
import { AgendamentoDetalhes, type Cancelamento } from './AgendamentoDetalhes'
import { AgendamentoForm, type AgendamentoNovo } from './AgendamentoForm'

const col = columnsFor<PixAgendamento>()
const colunas = col.columns([
  col.accessor('contatoNome', {
    header: 'Para quem',
    sortFn: 'text',
    cell: (c) => {
      const chave = c.row.original.chave
      return (
        <span className="flex max-w-44 flex-col lg:max-w-72">
          <span className="truncate" title={c.getValue()}>
            {c.getValue()}
          </span>
          {chave && (
            <span className="truncate text-caption text-content-secondary">
              {CHAVE_LABEL[chave.tipo]} · {chave.valor}
            </span>
          )}
        </span>
      )
    },
  }),
  col.accessor('data', {
    header: 'Data',
    sortFn: 'alphanumeric',
    cell: (c) => diaBR(c.getValue()),
  }),
  col.accessor('recorrencia', {
    header: 'Recorrência',
    sortFn: 'text',
    cell: (c) => {
      const a = c.row.original
      return (
        <span className="flex flex-col">
          {RECORRENCIA_LABEL[c.getValue()]}
          {a.recorrencia !== 'unica' && (
            <span className="text-caption text-content-secondary">
              {a.ate ? `até ${diaBR(a.ate)}` : 'até cancelar'}
            </span>
          )}
        </span>
      )
    },
  }),
  col.accessor('valor', {
    header: 'Valor',
    sortFn: 'basic',
    cell: (c) => <Money value={c.getValue()} />,
  }),
])

const naoGravou = {
  title: 'Não foi possível salvar',
  description: 'O agendamento mudou ou o navegador não deixou gravar. Recarregue a tela.',
  tone: 'erro' as const,
}

const rotulo = (a: PixAgendamento) => `Pix para ${a.contatoNome} em ${diaBR(a.data)}`

/**
 * Pix agendado (H6.9): agendamentos únicos e
 * recorrentes, do mais próximo ao mais distante, com total do período, detalhes, edição,
 * cancelamento e a aba dos cancelados.
 */
export function AgendadoPage() {
  const { account, dados, consulta } = usePixConta()
  const agendar = useMutacao(servicos.pix.agendar)
  const toast = useToast()
  const auth = usePixAuthorize()
  const [aba, setAba] = useState('agendados')
  const [form, setForm] = useState<{ editando?: PixAgendamento; chave: number } | null>(null)
  const [detalheId, setDetalheId] = useState<string | null>(null)

  const listas = useMemo(
    () => (dados ? { ativos: ativos(dados), cancelados: cancelados(dados) } : null),
    [dados],
  )

  if (!dados && (consulta.carregando || consulta.erro)) return <ConsultaEstado {...consulta} />
  if (!account || !dados || !listas)
    return <EmptyState kind="erro" title="Não foi possível abrir o Pix desta conta." />

  const resumo = resumoAgenda(dados)
  const detalhe = [...listas.ativos, ...listas.cancelados].find((a) => a.id === detalheId) ?? null
  const abrirNovo = () => setForm({ chave: Date.now() })

  const confirmar = (novo: AgendamentoNovo) => {
    const editando = form?.editando
    auth.ask(async () => {
      try {
        if (editando) {
          // Campos vazios vão como undefined para apagar o que havia (data final, descrição).
          const salvo = await atualizarAgendamento(account.id, editando.id, {
            ate: undefined,
            descricao: undefined,
            // O dia do mês só recomeça se a data ou a recorrência mudaram.
            diaDoMes:
              novo.data === editando.data && novo.recorrencia === editando.recorrencia
                ? editando.diaDoMes
                : undefined,
            ...novo,
          })
          toast({ title: 'Agendamento alterado', description: rotulo(salvo) })
        } else {
          const a = await agendar.executar({ conta: account.id, agendamento: novo })
          toast({ title: 'Pix agendado', description: rotulo(a) })
          setAba('agendados')
        }
        setForm(null)
      } catch {
        toast(naoGravou)
      }
    })
  }

  const cancelar = async (a: PixAgendamento, tipo: Cancelamento) => {
    try {
      if (tipo === 'envio' && a.recorrencia !== 'unica') {
        const r = await pularEnvio(account.id, a.id)
        if (!r) {
          toast(naoGravou)
          return
        }
        toast(
          r.seguinte
            ? {
                title: 'Envio cancelado',
                description: `A recorrência segue em ${diaBR(r.seguinte)}.`,
              }
            : { title: 'Agendamento cancelado', description: rotulo(a) },
        )
        if (!r.seguinte) setDetalheId(null)
        return
      }
      await servicos.pix.cancelarAgendamento({ conta: account.id, agendamentoId: a.id })
      toast({
        title: tipo === 'recorrencia' ? 'Recorrência cancelada' : 'Agendamento cancelado',
        description: rotulo(a),
      })
      setDetalheId(null)
    } catch {
      toast(naoGravou)
    }
  }

  const tabela = (lista: PixAgendamento[], caption: string) => (
    <DataTable
      caption={caption}
      data={lista}
      columns={colunas}
      getRowId={(a) => a.id}
      getRowLabel={rotulo}
      pageSize={10}
      rowActions={(a) => (
        <Button
          size="sm"
          variant="ghost"
          icon={Eye}
          aria-label={`Ver detalhes do ${rotulo(a)}`}
          onClick={() => setDetalheId(a.id)}
        >
          <span className="max-lg:sr-only">Detalhes</span>
        </Button>
      )}
    />
  )

  return (
    <>
      <PixPageHeader
        title={PIX_FEATURES.agendado.title}
        description="Pix únicos e recorrentes (semanais ou mensais) que saem sozinhos na data."
        actions={
          <Button icon={CalendarPlus} onClick={abrirNovo}>
            Agendar Pix
          </Button>
        }
      />

      <section aria-label="Resumo dos agendamentos" className="grid gap-4 sm:grid-cols-3">
        <Indicador titulo="Agendamentos ativos" valor={String(resumo.ativos)} />
        <Indicador titulo="Recorrências ativas" valor={String(resumo.recorrencias)} />
        <Indicador
          titulo={`Total dos próximos ${PERIODO_DIAS} dias`}
          valor={<Money value={resumo.total} />}
          nota={resumo.envios === 1 ? '1 envio' : `${resumo.envios} envios`}
        />
      </section>

      <div className="rounded-lg bg-surface p-6 shadow-card">
        <Tabs
          label="Situação dos agendamentos"
          value={aba}
          onValueChange={setAba}
          items={[
            {
              value: 'agendados',
              label: 'Agendados',
              count: listas.ativos.length,
              content: listas.ativos.length ? (
                tabela(listas.ativos, 'Pix agendados, do mais próximo ao mais distante')
              ) : (
                <EmptyState
                  title="Nenhum Pix agendado"
                  action={
                    <Button icon={CalendarPlus} onClick={abrirNovo}>
                      Agendar Pix
                    </Button>
                  }
                >
                  Agende um Pix único ou recorrente e ele sai sozinho na data.
                </EmptyState>
              ),
            },
            {
              value: 'cancelados',
              label: 'Cancelados',
              count: listas.cancelados.length,
              content: listas.cancelados.length ? (
                tabela(listas.cancelados, 'Pix agendados cancelados')
              ) : (
                <EmptyState kind="sem-resultado" title="Nenhum agendamento cancelado" />
              ),
            },
          ]}
        />
      </div>

      {form && (
        <AgendamentoForm
          key={form.chave}
          open
          onOpenChange={(o) => !o && setForm(null)}
          dados={dados}
          editando={form.editando}
          onConfirm={confirmar}
        />
      )}
      <AgendamentoDetalhes
        key={detalhe?.id}
        agendamento={form ? null : detalhe}
        onOpenChange={(o) => !o && setDetalheId(null)}
        onEditar={(a) => {
          setDetalheId(null)
          setForm({ editando: a, chave: Date.now() })
        }}
        onCancelar={cancelar}
      />
      {auth.dialogs}
    </>
  )
}

function Indicador({ titulo, valor, nota }: { titulo: string; valor: ReactNode; nota?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-surface p-5 shadow-card">
      <span className="text-detail text-content-secondary">{titulo}</span>
      <span className="text-title font-bold text-content">{valor}</span>
      {nota && <span className="text-caption text-content-secondary">{nota}</span>}
    </div>
  )
}
