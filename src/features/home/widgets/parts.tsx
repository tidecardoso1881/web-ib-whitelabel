import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  FileText,
  Repeat,
  RotateCcw,
  Search,
  Share2,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ChipGroup } from '@/components/controls/ChipGroup'
import { Money } from '@/components/data/Money'
import { cn } from '@/lib/cn'

/** Título de seção dentro do card ("DDA", "Índices"), na cor da marca. */
export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h3 className="text-label text-brand-primary">{children}</h3>
      {aside}
    </div>
  )
}

/** Faixa "rótulo ... valor" em fundo translúcido (resumos, listas de chaves). */
export function Strip({
  label,
  children,
  strong,
  className,
}: {
  label: ReactNode
  children?: ReactNode
  strong?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex min-h-7 items-center justify-between gap-3 rounded-sm bg-surface-raised px-3 py-1 text-detail',
        strong && 'font-bold',
        className,
      )}
    >
      <span className="min-w-0 truncate">{label}</span>
      {children !== undefined && <span className="shrink-0 tabular-nums">{children}</span>}
    </div>
  )
}

/** Lista de faixas com valor em dinheiro. */
export function StripList({ items }: { items: { rotulo: string; valor: number }[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((l) => (
        <li key={l.rotulo}>
          <Strip label={l.rotulo}>
            <Money value={l.valor} />
          </Strip>
        </li>
      ))}
    </ul>
  )
}

/** Escolha de período em pílulas (Figma: "Últimos 7 dias", "15", "30"...). */
export function Periods<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  className?: string
}) {
  return (
    <ChipGroup
      label={label}
      options={options}
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      className={cn(
        'flex-wrap gap-2 [&>*]:h-6 [&>*]:flex-1 [&>*]:justify-center [&>*]:px-3',
        className,
      )}
    />
  )
}

export type BarTone = 'light' | 'info' | 'danger' | 'success'
const BAR: Record<BarTone, string> = {
  light: 'bg-light',
  info: 'bg-info',
  danger: 'bg-danger',
  success: 'bg-success',
}

/** Linhas "rótulo | barra | valor" da Cobrança. */
export function Bars({
  rows,
}: {
  rows: { label: string; value: number; tone: BarTone; gapBefore?: boolean }[]
}) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 text-detail">
      {rows.map((r) => (
        <div key={r.label} className={cn('contents', r.gapBefore && '[&>*]:mt-3')}>
          <dt className="font-bold">{r.label}</dt>
          <dd aria-hidden className="h-2 overflow-hidden rounded-pill bg-surface-raised">
            <div
              className={cn('h-full rounded-pill', BAR[r.tone])}
              style={{ width: `${Math.max(4, Math.round((r.value / max) * 100))}%` }}
            />
          </dd>
          <dd className="text-right">
            <Money value={r.value} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Campo de linha (sublinhado), como "Linha digitável", "R$ 0,00" e "Data". */
export function LineInput({ label, placeholder }: { label: string; placeholder?: string }) {
  return (
    <input
      aria-label={label}
      placeholder={placeholder ?? label}
      className="min-w-0 flex-1 border-b border-line-subtle bg-transparent py-1.5 text-body text-content placeholder:text-content-secondary focus-visible:border-brand-primary focus-visible:outline-none"
    />
  )
}

/** Botão quadrado com seta (seguir). */
export function GoButton({
  label,
  to = '/banco/em-breve/transferencias',
}: {
  label: string
  to?: string
}) {
  return (
    <Link
      to={to}
      aria-label={label}
      className="flex size-8 shrink-0 items-center justify-center rounded-md border border-brand-primary text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
    >
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  )
}

/** Busca em pílula ("Buscar favorecido cadastrado"). */
export function SearchPill({ label }: { label: string }) {
  return (
    <div className="flex h-10 items-center gap-3 rounded-pill bg-surface-raised px-5 focus-within:outline-2 focus-within:outline-line-focus">
      <input
        aria-label={label}
        placeholder={label}
        className="min-w-0 flex-1 bg-transparent text-body text-content placeholder:text-content-secondary focus:outline-none"
      />
      <Search aria-hidden className="size-5 shrink-0" />
    </div>
  )
}

/** Valor com a seta de entrada (para baixo) ou saída (para cima). */
export function Flow({ value }: { value: number }) {
  const Icon = value < 0 ? ArrowUpRight : ArrowDownLeft
  return (
    <span className="flex shrink-0 items-center justify-end gap-2 text-detail">
      <Icon
        aria-label={value < 0 ? 'Saída' : 'Entrada'}
        className={cn('size-4', value < 0 ? 'text-brand-secondary' : 'text-brand-primary')}
      />
      <Money value={value} bare className="min-w-20 text-right" />
    </span>
  )
}

const ACTION = {
  comprovante: { icon: FileText, label: 'Ver comprovante' },
  devolver: { icon: RotateCcw, label: 'Devolver' },
  repetir: { icon: Repeat, label: 'Repetir' },
  seguir: { icon: ArrowRight, label: 'Ver' },
} as const

/** Ícone de ação no fim da linha; leva ao "Em breve" da área. */
export function RowAction({
  kind,
  what,
  area,
  to,
}: {
  kind: keyof typeof ACTION
  what: string
  area: string
  /** Endereço próprio (ex.: o comprovante da transação); sem ele, o "Em breve" da área. */
  to?: string
}) {
  const { icon: Icon, label } = ACTION[kind]
  return (
    <Link
      to={to ?? `/banco/em-breve/${area}`}
      aria-label={`${label}: ${what}`}
      className="flex size-7 shrink-0 items-center justify-center rounded-md text-content-secondary hover:bg-surface-raised hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
    >
      <Icon aria-hidden className="size-4" />
    </Link>
  )
}

/** Compartilhar (usa o compartilhar do aparelho quando existe). */
export function ShareButton({ text, label }: { text: string; label: string }) {
  return (
    <button
      type="button"
      aria-label={`Compartilhar ${label}`}
      onClick={() => {
        if (navigator.share) navigator.share({ text }).catch(() => undefined)
        else navigator.clipboard?.writeText(text).catch(() => undefined)
      }}
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-content-secondary hover:bg-surface-raised hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
    >
      <Share2 aria-hidden className="size-4" />
    </button>
  )
}

/** Etiqueta curta em pílula (canal "TED", tipo de chave "CNPJ"). */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 min-w-14 shrink-0 items-center justify-center rounded-sm bg-surface-raised px-2 text-caption font-bold',
        className,
      )}
    >
      {children}
    </span>
  )
}
