import { QrCode } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { BrandCard } from '@/components/brand/BrandCard'
import { ChipGroup } from '@/components/controls/ChipGroup'
import { CopyButton } from '@/components/data/CopyButton'
import { Money } from '@/components/data/Money'
import { EmptyState } from '@/components/feedback/EmptyState'
import type { DadosConta, Periodo } from '@/demo/conta'
import type { Span } from '../layout'
import { Bar, InlineInput, MoveList, Row } from './parts'

export interface WidgetProps {
  dados: DadosConta
  h: Span
  w: Span
}

const PERIODOS: { value: Periodo; label: string }[] = [
  { value: '7', label: '7 dias' },
  { value: '15', label: '15 dias' },
  { value: '30', label: '30 dias' },
  { value: 'futuros', label: 'Futuros' },
]

export function ExtratoWidget({ dados, h }: WidgetProps) {
  const [p, setP] = useState<Periodo>('7')
  const { entradas, saidas } = dados.extrato[p]
  const pct = Math.round((entradas / (entradas + saidas)) * 100)
  return (
    <div className="flex flex-col gap-3">
      <ChipGroup
        label="Período do extrato"
        options={PERIODOS}
        value={p}
        onValueChange={(v) => v && setP(v as Periodo)}
        className="flex-wrap"
      />
      <div className="flex items-center gap-5">
        {h > 1 && (
          <div
            aria-hidden
            className="grid size-20 shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(var(--color-brand-primary) ${pct}%, var(--color-surface-raised) 0)`,
            }}
          >
            <span className="grid size-16 place-items-center rounded-full bg-app text-detail font-bold">
              {pct}%
            </span>
          </div>
        )}
        <div className="flex flex-1 flex-col gap-1">
          <Row label="Saldo">
            <Money value={dados.saldo} />
          </Row>
          <Row label="Entradas">
            <Money value={entradas} />
          </Row>
          <Row label="Saídas">
            <Money value={saidas} />
          </Row>
        </div>
      </div>
      {h > 1 && (
        <MoveList
          title="Hoje"
          items={dados.movimentos.filter((m) => m.dia === 'hoje').slice(0, h > 2 ? 3 : 1)}
        />
      )}
      {h > 2 && (
        <MoveList title="Ontem" items={dados.movimentos.filter((m) => m.dia === 'ontem')} />
      )}
    </div>
  )
}

export function PagarWidget({ dados, h }: WidgetProps) {
  return (
    <div className="flex flex-col gap-4">
      <InlineInput label="Linha digitável ou Pix copia e cola" button="Continuar o pagamento" />
      {h > 1 && (
        <div className="grid grid-cols-3 gap-2 text-caption">
          <div>
            <p className="text-brand-primary">Valor a pagar</p>
            <p>-</p>
          </div>
          <div>
            <p className="text-brand-primary">Vencimento</p>
            <p>-</p>
          </div>
          <div>
            <p className="text-brand-primary">Beneficiário</p>
            <p>-</p>
          </div>
        </div>
      )}
      {h > 2 && (
        <MoveList
          title="Pagos hoje"
          items={dados.movimentos.filter((m) => m.valor < 0 && m.dia === 'hoje')}
        />
      )}
    </div>
  )
}

export function BannerCartaoWidget({ h }: WidgetProps) {
  return (
    <div className="flex h-full items-center gap-4">
      <BrandCard className={h > 1 ? 'w-40 shrink-0' : 'w-28 shrink-0'} />
      <div className="flex flex-col items-start gap-2">
        <p className="text-label font-bold text-content">
          Segurança, praticidade e controle dos seus gastos
        </p>
        {h > 1 && (
          <p className="text-caption text-content-secondary">
            Simplifique a gestão das suas finanças com o cartão de débito da empresa.
          </p>
        )}
        <Link
          to="/banco/em-breve/cartoes"
          className="rounded-md bg-brand-fill px-3 py-1.5 text-detail font-bold text-on-brand focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          Peça o seu
        </Link>
      </div>
    </div>
  )
}

const COB = [
  { value: '7', label: 'Últimos 7 dias' },
  { value: '15', label: '15' },
  { value: '30', label: '30' },
  { value: 'total', label: 'Total' },
] as const

export function CobrancaWidget({ dados, h }: WidgetProps) {
  const [p, setP] = useState<(typeof COB)[number]['value']>('7')
  if (!dados.cobranca)
    return (
      <EmptyState size="compact" title="Nenhum boleto emitido">
        Emita o primeiro boleto em Cobrança.
      </EmptyState>
    )
  const c = dados.cobranca[p]
  const max = Math.max(c.pagos, c.vencidos, c.aVencer)
  return (
    <div className="flex flex-col gap-3">
      {h > 1 && (
        <ChipGroup
          label="Período da cobrança"
          options={[...COB]}
          value={p}
          onValueChange={(v) => v && setP(v as typeof p)}
          className="flex-wrap"
        />
      )}
      {h > 1 && (
        <>
          <Row label="Pagos">
            <Money value={c.pagos} />
          </Row>
          <Bar value={c.pagos} max={max} />
          <Row label="Vencidos">
            <Money value={c.vencidos} />
          </Row>
          <Bar value={c.vencidos} max={max} tone="danger" />
        </>
      )}
      <Row label="Total a vencer">
        <Money value={c.aVencer} />
      </Row>
      <Bar value={c.aVencer} max={max} tone="success" />
    </div>
  )
}

export function MulticontasWidget({ dados, h }: WidgetProps) {
  const m = dados.multicontas
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-caption text-brand-primary">Saldo total</p>
          <Money value={m.saldoTotal} className="text-subtitle font-bold" />
        </div>
        <div>
          <p className="text-caption text-brand-primary">Total de contas</p>
          <p className="text-subtitle font-bold">{m.contas}</p>
        </div>
      </div>
      {h > 1 && (
        <Row
          label={`${m.agendadas} transações agendadas`}
          className="rounded-md bg-surface-raised px-3 py-2"
        >
          <Money value={m.valorAgendado} />
        </Row>
      )}
    </div>
  )
}

const LIM = ['PIX', 'TED', 'Pagamentos', 'Saque'] as const

export function LimitesWidget({ dados, h }: WidgetProps) {
  const [t, setT] = useState<(typeof LIM)[number]>('PIX')
  const l = dados.limites[t]
  return (
    <div className="flex flex-col gap-3">
      <p className="text-caption text-content-secondary">Disponíveis · 6h às 19h59</p>
      <ChipGroup
        label="Tipo de limite"
        options={LIM.map((v) => ({ value: v, label: v }))}
        value={t}
        onValueChange={(v) => v && setT(v as typeof t)}
        className="flex-wrap"
      />
      <Row label="Pessoa jurídica">
        <Money value={l.pj} />
      </Row>
      {h > 1 && (
        <Row label="Pessoa física">
          <Money value={l.pf} />
        </Row>
      )}
    </div>
  )
}

export function TransferirWidget({ h }: WidgetProps) {
  return (
    <div className="flex flex-col gap-4">
      <InlineInput label="Buscar favorecido cadastrado" button="Buscar" />
      {h > 1 && (
        <div className="grid grid-cols-2 gap-3">
          <input
            aria-label="Valor"
            placeholder="R$ 0,00"
            className="border-b border-line-subtle bg-transparent py-1.5 text-detail text-content placeholder:text-content-secondary focus-visible:border-brand-primary focus-visible:outline-none"
          />
          <input
            aria-label="Data"
            placeholder="Data"
            className="border-b border-line-subtle bg-transparent py-1.5 text-detail text-content placeholder:text-content-secondary focus-visible:border-brand-primary focus-visible:outline-none"
          />
        </div>
      )}
    </div>
  )
}

export function PixWidget({ dados, h }: WidgetProps) {
  return (
    <div className="flex gap-4">
      {h > 1 && (
        <div className="flex flex-col items-center gap-1">
          <span className="grid size-20 place-items-center rounded-md bg-light text-content-on-light">
            <QrCode aria-hidden className="size-14" />
          </span>
          <span className="text-caption text-content-secondary">QR code estático</span>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-caption text-brand-primary">Minhas chaves</p>
        {dados.pix.chaves.slice(0, h > 1 ? 3 : 1).map((c) => (
          <div key={c.tipo} className="flex items-center justify-between gap-2 text-detail">
            <span className="w-14 shrink-0 font-bold whitespace-nowrap">{c.tipo}</span>
            <span className="min-w-0 flex-1 truncate text-content-secondary">{c.valor}</span>
            <CopyButton text={c.valor} label={`chave ${c.tipo}`} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function AprovacoesWidget({ dados, h }: WidgetProps) {
  if (dados.aprovacoes.length === 0)
    return (
      <EmptyState size="compact" title="Nada para aprovar">
        Quando alguém pedir uma aprovação, ela aparece aqui.
      </EmptyState>
    )
  return (
    <ul className="flex flex-col gap-1.5">
      {dados.aprovacoes.slice(0, h === 1 ? 2 : 4).map((a) => (
        <li key={a.tipo}>
          <Row label={a.tipo} className="rounded-md bg-surface-raised px-3 py-1.5">
            {a.pendentes.toLocaleString('pt-BR')} pendentes
          </Row>
        </li>
      ))}
    </ul>
  )
}
