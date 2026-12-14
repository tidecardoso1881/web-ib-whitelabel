import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ArrowRight } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { Money } from '@/components/data/Money'
import { columnsFor } from '@/components/data/tableSetup'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useToast } from '@/components/feedback/toastContext'
import { PageHeader } from '@/components/navigation/PageHeader'
import { servicos } from '@/servicos'
import type { ContaConsolidada, DiaPrevisto } from '@/servicos/contratos/multicontas'
import { useConsulta, useMutacao, useSession } from '@/servicos/react'

const col = columnsFor<ContaConsolidada>()

/** "sáb 13/12" a partir de "2026-12-13" (sem desvio de fuso). */
function rotuloDoDia(data: string) {
  const [a, m, d] = data.split('-').map(Number)
  return format(new Date(a, m - 1, d), 'EEE dd/MM', { locale: ptBR })
}

/**
 * Multicontas (H12.10): o consolidado de todas as contas do usuário, a previsão dos próximos
 * 7 dias e o jeito de trocar de conta.
 */
export function MulticontasPage() {
  const sessao = useSession()
  const usuario = sessao?.userId ?? ''
  const atual = sessao?.accountId
  const navigate = useNavigate()
  const toast = useToast()
  const consulta = useConsulta(
    usuario ? ['multicontas', usuario] : null,
    () => servicos.multicontas.consolidado({ usuario }),
    [usuario],
  )
  const trocar = useMutacao((conta: string) => servicos.contas.trocar({ conta }))

  const colunas = useMemo(
    () =>
      col.columns([
        col.accessor('razaoSocial', {
          header: 'Empresa',
          sortFn: 'text',
          cell: (c) => (
            <span className="flex max-w-56 flex-col leading-tight lg:max-w-80">
              <span className="truncate text-content" title={c.getValue()}>
                {c.getValue()}
              </span>
              <span className="text-caption text-content-secondary">
                CNPJ {c.row.original.cnpjMascarado}
              </span>
            </span>
          ),
        }),
        col.accessor('conta', {
          header: 'Agência e conta',
          enableSorting: false,
          cell: (c) => `${c.row.original.agencia} · ${c.getValue()}`,
        }),
        col.accessor('saldo', {
          header: 'Saldo',
          sortFn: 'basic',
          cell: (c) => <Money value={c.getValue()} />,
        }),
        col.accessor('entradasDia', {
          header: 'Entradas do dia',
          sortFn: 'basic',
          cell: (c) => <Money value={c.getValue()} />,
        }),
        col.accessor('saidasDia', {
          header: 'Saídas do dia',
          sortFn: 'basic',
          cell: (c) => <Money value={c.getValue()} />,
        }),
        col.accessor('agendado', {
          header: 'Agendado',
          sortFn: 'basic',
          cell: (c) => (
            <span className="flex flex-col leading-tight">
              <Money value={c.getValue()} />
              <span className="text-caption text-content-secondary">
                {c.row.original.agendadas === 1
                  ? '1 operação'
                  : `${c.row.original.agendadas} operações`}
              </span>
            </span>
          ),
        }),
      ]),
    [],
  )

  async function acessar(conta: ContaConsolidada) {
    try {
      await trocar.executar(conta.id)
      navigate('/banco')
    } catch {
      toast({
        title: 'Não foi possível trocar de conta',
        description: 'Tente de novo em instantes.',
        tone: 'erro',
      })
    }
  }

  return (
    <section className="flex flex-1 flex-col gap-6">
      <PageHeader
        title="Multicontas"
        subtitle="O consolidado das suas empresas e a troca de conta."
        crumbs={[{ label: 'Início', to: '/banco' }, { label: 'Multicontas' }]}
      />
      <ConsultaEstado
        carregando={consulta.carregando}
        erro={consulta.erro}
        recarregar={consulta.recarregar}
      >
        {consulta.dados && (
          <>
            <section aria-label="Resumo das contas" className="grid gap-4 sm:grid-cols-3">
              <Indicador titulo="Saldo total" valor={<Money value={consulta.dados.saldoTotal} />} />
              <Indicador titulo="Contas" valor={String(consulta.dados.quantidadeContas)} />
              <Indicador
                titulo="Total agendado"
                valor={<Money value={consulta.dados.totalAgendado} />}
                nota={
                  consulta.dados.quantidadeAgendada === 1
                    ? '1 operação agendada'
                    : `${consulta.dados.quantidadeAgendada} operações agendadas`
                }
              />
            </section>

            <section
              aria-label="Contas da empresa"
              className="flex flex-col gap-3 rounded-lg bg-surface p-6 shadow-card"
            >
              <h2 className="text-subtitle text-content">Suas contas</h2>
              <DataTable
                caption="Contas do usuário"
                data={consulta.dados.contas}
                columns={colunas}
                getRowId={(c) => c.id}
                getRowLabel={(c) => `conta ${c.razaoSocial}`}
                pageSize={10}
                rowActions={(c) =>
                  c.id === atual ? (
                    <Badge tone="info">Conta atual</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      iconEnd={ArrowRight}
                      loading={trocar.executando}
                      aria-label={`Acessar esta conta: ${c.razaoSocial}`}
                      onClick={() => void acessar(c)}
                    >
                      Acessar esta conta
                    </Button>
                  )
                }
              />
            </section>

            <PrevisaoSemana dias={consulta.dados.proximosDias} />
          </>
        )}
      </ConsultaEstado>
    </section>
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

/** Barras simples em HTML: a largura é a parte do maior valor da semana (sem biblioteca). */
function PrevisaoSemana({ dias }: { dias: DiaPrevisto[] }) {
  const maior = Math.max(1, ...dias.flatMap((d) => [d.entradas, d.saidas]))
  const largura = (v: number) => (v <= 0 ? 0 : Math.max(2, Math.round((v / maior) * 100)))
  return (
    <section
      aria-label="Próximos 7 dias"
      className="flex flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-subtitle text-content">Próximos 7 dias</h2>
        <p className="text-detail text-content-secondary">
          Entradas e saídas previstas, somando todas as contas.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {dias.map((d) => (
          <li key={d.data} className="grid gap-2 sm:grid-cols-[--spacing(24)_1fr]">
            <span className="text-detail font-bold text-content capitalize">
              {rotuloDoDia(d.data)}
            </span>
            <div className="flex flex-col gap-1.5">
              <Barra rotulo="Entradas" valor={d.entradas} largura={largura(d.entradas)} entrada />
              <Barra rotulo="Saídas" valor={d.saidas} largura={largura(d.saidas)} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Barra({
  rotulo,
  valor,
  largura,
  entrada = false,
}: {
  rotulo: string
  valor: number
  largura: number
  entrada?: boolean
}) {
  return (
    <div className="grid grid-cols-[--spacing(18)_1fr_auto] items-center gap-3 text-caption">
      <span className="text-content-secondary">{rotulo}</span>
      <span aria-hidden className="h-2 rounded-full bg-surface-raised">
        <span
          className={`block h-2 rounded-full ${entrada ? 'bg-brand-primary' : 'bg-brand-secondary'}`}
          style={{ width: `${largura}%` }}
        />
      </span>
      <Money value={valor} className="text-content" />
    </div>
  )
}
