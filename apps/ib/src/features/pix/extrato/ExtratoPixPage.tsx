import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import { format, isToday, isYesterday } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Lock,
  ReceiptText,
  Undo2,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@ib/ui/actions/Button'
import { Tabs } from '@ib/ui/controls/Tabs'
import { ListToolbar } from '@ib/ui/data/ListToolbar'
import { FilterSheet } from '@ib/ui/data/FilterSheet'
import { Money } from '@ib/ui/data/Money'
import { PeriodFilter } from '@ib/ui/data/PeriodFilter'
import { periodLabel, presetRange, type Period } from '@ib/ui/data/dates'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import { Badge } from '@ib/ui/feedback/Badge'
import { useToast } from '@ib/ui/feedback/toastContext'
import { SearchField } from '@ib/ui/fields/SearchField'
import { Tooltip } from '@ib/ui/overlays/Tooltip'
import { useRecurso, useRotaLiberada } from '@/config/useRecurso'
import { cn } from '@ib/ui/lib/cn'
import { PixPageHeader } from '../components/PixPageHeader'
import { PIX_FEATURES, devolverPixPath } from '../routes'
import { usePixConta } from '../usePixConta'
import {
  ABAS,
  TIPO_LABEL,
  agruparPorDia,
  filtrar,
  linhasDoExtrato,
  naAba,
  type PixAba,
  type PixLinha,
  type PixLinhaTipo,
} from './extrato'

const ICONE: Record<PixLinhaTipo, LucideIcon> = {
  recebido: ArrowDownLeft,
  enviado: ArrowUpRight,
  devolvido: Undo2,
  agendado: CalendarClock,
}

const periodoPadrao = (): Period => ({ preset: '30', ...presetRange('30') })

const semFiltros = (periodo: Period, busca: string) =>
  periodo.preset === '30' && busca.trim() === ''

/** "Hoje", "Ontem" ou "sexta-feira, 12 de dezembro". */
function nomeDoDia(dia: string) {
  const [y, m, d] = dia.split('-').map(Number)
  const data = new Date(y, m - 1, d)
  if (isToday(data)) return 'Hoje'
  if (isYesterday(data)) return 'Ontem'
  return format(data, "EEEE, dd 'de' MMMM", { locale: ptBR })
}

function baixarCsv(linhas: PixLinha[]) {
  const celulas = (l: PixLinha) =>
    [
      // Texto digitado que começa com = + - @ viraria fórmula na planilha: entra como texto.
      ...[l.dia, TIPO_LABEL[l.tipo], l.nome, l.descricao ?? ''].map((c) =>
        /^[\s\uFEFF]*[=+\-@\t\r]/.test(c) ? `'${c}` : c,
      ),
      // O valor é gerado pelo app (só número), então sai como está.
      l.valor.toFixed(2).replace('.', ','),
    ]
      .map((c) => `"${c.replace(/"/g, '""')}"`)
      .join(';')
  const texto = ['Data;Tipo;Nome;Descrição;Valor', ...linhas.map(celulas)].join('\n')
  const url = URL.createObjectURL(new Blob([`﻿${texto}`], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'extrato-pix.csv'
  a.click()
  // Alguns navegadores ainda leem o endereço logo depois do clique.
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/**
 * Extrato Pix (H6.7): Pix enviados, recebidos e agendados da conta, agrupados por dia, com
 * abas, filtro de período, busca por nome ou chave, comprovante e "Devolver" nos recebidos.
 */
export function ExtratoPixPage() {
  const { account, dados, consulta } = usePixConta()
  const toast = useToast()
  const [aba, setAba] = useState<PixAba>('todos')
  const [periodo, setPeriodo] = useState<Period>(periodoPadrao)
  const [rascunho, setRascunho] = useState<Period>(periodo)
  const [busca, setBusca] = useState('')
  const [filtrando, setFiltrando] = useState(false)

  const todas = useMemo(() => (dados ? linhasDoExtrato(dados) : []), [dados])
  const filtradas = useMemo(() => filtrar(todas, { periodo, busca }), [todas, periodo, busca])

  if (!dados && (consulta.carregando || consulta.erro)) return <ConsultaEstado {...consulta} />
  if (!account || !dados)
    return <EmptyState kind="erro" title="Não foi possível abrir o Pix desta conta." />

  const visiveis = naAba(filtradas, aba)
  const limpar = () => {
    setPeriodo(periodoPadrao())
    setRascunho(periodoPadrao())
    setBusca('')
  }
  const filtrosAtivos = periodo.preset === '30' ? 0 : 1

  const lista = (
    <div className="flex flex-col gap-6">
      {visiveis.length === 0 ? (
        <EmptyState
          kind={todas.length === 0 ? 'vazio' : 'sem-resultado'}
          title={todas.length === 0 ? 'Nenhum Pix ainda' : 'Nenhum Pix encontrado'}
          action={
            !semFiltros(periodo, busca) && (
              <Button variant="secondary" onClick={limpar}>
                Limpar filtros
              </Button>
            )
          }
        >
          {aba === 'agendados'
            ? 'Quando você agendar um Pix, ele aparece aqui.'
            : 'Mude a aba, o período ou a busca para ver outros Pix.'}
        </EmptyState>
      ) : (
        agruparPorDia(visiveis).map((g) => {
          const titulo = `dia-${g.dia}`
          return (
            <section key={g.dia} aria-labelledby={titulo} className="flex flex-col gap-1">
              <header className="flex items-center justify-between gap-4 rounded-md bg-surface-raised px-4 py-2">
                <h2 id={titulo} className="text-label font-bold text-content capitalize">
                  {nomeDoDia(g.dia)}
                </h2>
                <p className="text-detail text-content-secondary">
                  Total do dia: <Money value={g.total} />
                </p>
              </header>
              <ul className="flex flex-col divide-y divide-line-subtle">
                {g.linhas.map((l) => (
                  <LinhaDoPix key={l.id} linha={l} />
                ))}
              </ul>
            </section>
          )
        })
      )}
    </div>
  )

  return (
    <>
      <PixPageHeader
        title={PIX_FEATURES.extrato.title}
        description="Pix enviados, recebidos e agendados da sua conta."
      />
      <div className="flex flex-col gap-5 rounded-lg bg-surface p-6 shadow-card">
        <ListToolbar
          onDownload={() => baixarCsv(visiveis)}
          onReload={() => toast({ title: 'Extrato Pix atualizado' })}
          onFilter={() => {
            setRascunho(periodo)
            setFiltrando(true)
          }}
          activeFilters={filtrosAtivos}
        >
          <SearchField
            label="Buscar por nome ou chave"
            placeholder="Buscar por nome ou chave"
            value={busca}
            onValueChange={setBusca}
          />
        </ListToolbar>
        <p className="text-detail text-content-secondary">
          Período: {periodLabel(periodo)}. Os Pix agendados aparecem com a data do envio.
        </p>
        <Tabs
          label="Tipo de Pix"
          value={aba}
          onValueChange={(v) => setAba(v as PixAba)}
          items={ABAS.map((a) => ({
            value: a.value,
            label: a.label,
            count: naAba(filtradas, a.value).length,
            content: a.value === aba ? lista : null,
          }))}
        />
      </div>
      <FilterSheet
        open={filtrando}
        onOpenChange={setFiltrando}
        sections={[
          {
            value: 'periodo',
            title: 'Período',
            content: <PeriodFilter value={rascunho} onChange={setRascunho} hideLabel />,
          },
        ]}
        defaultOpen={['periodo']}
        onClear={() => setRascunho(periodoPadrao())}
        onApply={() => {
          setPeriodo(rascunho)
          setFiltrando(false)
        }}
        applyDisabled={rascunho.preset === 'personalizado' && !(rascunho.from && rascunho.to)}
      />
    </>
  )
}

function LinhaDoPix({ linha: l }: { linha: PixLinha }) {
  const Icone = ICONE[l.tipo]
  const entrada = l.valor > 0
  const resumo = `${TIPO_LABEL[l.tipo]} ${entrada ? 'de' : 'para'} ${l.nome}`
  const conteudo = (
    <>
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-raised',
          entrada ? 'text-success' : 'text-content-secondary',
        )}
      >
        <Icone aria-hidden className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="truncate text-body text-content">{l.nome}</span>
        <span className="flex flex-wrap items-center gap-2 text-detail text-content-secondary">
          {TIPO_LABEL[l.tipo]}
          {l.descricao && <span className="truncate">· {l.descricao}</span>}
          {l.recorrente && <Badge tone="info">Recorrente</Badge>}
        </span>
      </span>
      <Money value={l.valor} className="shrink-0 text-body font-bold text-content" />
    </>
  )
  return (
    <li className="relative flex items-center gap-2 rounded-md py-2 hover:bg-surface-raised">
      <div className="flex min-w-0 flex-1 items-center gap-3 px-2 py-1">{conteudo}</div>
      {l.realizado && <Comprovante id={l.id} resumo={resumo} />}
      {l.tipo === 'recebido' && l.devolvivel > 0 && <Devolver id={l.id} resumo={resumo} />}
    </li>
  )
}

/**
 * Ícone de comprovante no fim da linha realizada (como no Extrato da conta): o link cobre a linha
 * inteira (`after:absolute`). Com o recurso bloqueado na demonstração, leva um cadeado.
 */
function Comprovante({ id, resumo }: { id: string; resumo: string }) {
  const { liberado } = useRecurso('extrato.comprovante')
  const Icone = liberado ? ReceiptText : Lock
  return (
    <Tooltip content="Comprovante">
      <Link
        to={`/banco/comprovante/${encodeURIComponent(id)}`}
        aria-label={`Ver comprovante: ${resumo}${liberado ? '' : ' (bloqueado na demonstração)'}`}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-brand-primary after:absolute after:inset-0 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
      >
        <Icone aria-hidden className="size-5" />
      </Link>
    </Tooltip>
  )
}

/** "Devolver" de um Pix recebido: com o recurso bloqueado na demonstração, leva um cadeado. */
function Devolver({ id, resumo }: { id: string; resumo: string }) {
  const caminho = devolverPixPath(id)
  const liberado = useRotaLiberada(caminho)
  return (
    <Link
      to={caminho}
      aria-label={`Devolver ${resumo}${liberado ? '' : ' (bloqueado na demonstração)'}`}
      className="relative inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-label text-brand-primary hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
    >
      Devolver
      {!liberado && <Lock aria-hidden className="size-4 text-content-secondary" />}
    </Link>
  )
}
