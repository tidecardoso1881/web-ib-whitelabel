import { ArrowDownLeft, ArrowUpDown, ArrowUpRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { ChipGroup } from '@/components/controls/ChipGroup'
import { formatBRL, Money } from '@/components/data/Money'
import { useHideValues } from '@/components/data/hideValues'
import { fluxoPix, type PixFluxoPonto, type PixPeriodo } from '@/demo/pix'
import { cn } from '@/lib/cn'
import { PixCard } from '../components/PixCard'

const PERIODOS: { value: PixPeriodo; label: string }[] = [
  { value: '1D', label: '1D' },
  { value: '1S', label: '1S' },
  { value: '1M', label: '1M' },
  { value: '3M', label: '3M' },
  { value: '6M', label: '6M' },
  { value: '1A', label: '1A' },
]

const NOME: Record<PixPeriodo, string> = {
  '1D': 'hoje',
  '1S': 'na semana',
  '1M': 'no mês',
  '3M': 'em 3 meses',
  '6M': 'em 6 meses',
  '1A': 'no ano',
}

/** Passo "redondo" para o eixo: 1, 2, 2,5 ou 5 vezes uma potência de 10. */
function niceStep(raw: number) {
  const pow = 10 ** Math.floor(Math.log10(raw))
  const n = raw / pow
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow
}

/** Valor curto do eixo: R$25k, R$1,2mi. */
function abrev(v: number) {
  if (v >= 1_000_000)
    return `R$${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}mi`
  if (v >= 1_000) return `R$${(v / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k`
  return `R$${v}`
}

/** Curva suave que passa pelos pontos (Catmull-Rom convertida em Bézier). */
function curva(pts: [number, number][]) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const [p1, p2] = [pts[i], pts[i + 1]]
    const p3 = pts[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`
  }
  return d
}

const maior = (pontos: PixFluxoPonto[]) =>
  pontos.reduce((a, p, i) => (p.entradas > pontos[a].entradas ? i : a), 0)

/**
 * Fluxo de caixa do Pix (protótipo do Tide, 12/12): duas linhas suaves, entradas e saídas,
 * com eixo em reais abreviados, uma guia tracejada por ponto e o ponto escolhido destacado.
 */
export function FluxoCard({ accountId }: { accountId: string }) {
  const [periodo, setPeriodo] = useState<PixPeriodo>('1S')
  const f = fluxoPix(periodo, accountId)
  const [escolhido, setEscolhido] = useState<number | null>(null)
  const sel = escolhido !== null && escolhido < f.pontos.length ? escolhido : maior(f.pontos)

  return (
    <PixCard
      title="Fluxo de caixa Pix"
      info="Entradas e saídas por Pix no período escolhido. Clique num dia para destacar."
      actions={
        <ChipGroup
          label="Período do fluxo de caixa"
          options={PERIODOS}
          value={periodo}
          onValueChange={(v) => {
            setPeriodo(v as PixPeriodo)
            setEscolhido(null)
          }}
        />
      }
    >
      <Grafico pontos={f.pontos} periodo={periodo} sel={sel} onSelect={setEscolhido} />
      <dl className="grid grid-cols-3 gap-3">
        <Total icon={ArrowDownLeft} label="Entradas" tone="text-brand-primary">
          <Money value={f.entradas} />
        </Total>
        <Total icon={ArrowUpRight} label="Saídas" tone="text-brand-secondary">
          <Money value={f.saidas} />
        </Total>
        <Total icon={ArrowUpDown} label="Saldo" tone="text-content-secondary">
          <Money value={f.saldo} />
        </Total>
      </dl>
    </PixCard>
  )
}

function Grafico({
  pontos,
  periodo,
  sel,
  onSelect,
}: {
  pontos: PixFluxoPonto[]
  periodo: PixPeriodo
  sel: number
  onSelect: (i: number) => void
}) {
  const hidden = useHideValues()
  const max = Math.max(...pontos.flatMap((p) => [p.entradas, p.saidas]), 1)
  const step = niceStep(max / 5)
  const top = Math.ceil(max / step) * step
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => top - i * step)
  const n = pontos.length
  const x = (i: number) => (n === 1 ? 50 : 3 + (i * 94) / (n - 1))
  const y = (v: number) => 4 + (1 - v / top) * 92
  const linha = (k: 'entradas' | 'saidas') => curva(pontos.map((p, i) => [x(i), y(p[k])]))
  const p = pontos[sel]

  return (
    <figure className="flex flex-col gap-2">
      <div className="flex gap-2">
        <ul
          aria-hidden
          className="flex h-44 w-14 shrink-0 flex-col justify-between text-right text-caption text-content-secondary"
        >
          {ticks.map((t) => (
            <li key={t}>{hidden ? 'R$ •••' : abrev(t)}</li>
          ))}
        </ul>
        <div className="relative h-44 min-w-0 flex-1">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            role="img"
            aria-label={
              hidden
                ? `Entradas e saídas por Pix ${NOME[periodo]}, valores ocultos`
                : `Entradas e saídas por Pix ${NOME[periodo]}`
            }
          >
            {pontos.map((pt, i) => (
              <line
                key={pt.rotulo}
                x1={x(i)}
                x2={x(i)}
                y1="0"
                y2="100"
                stroke="var(--color-line-subtle)"
                strokeDasharray="3 3"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {!hidden && (
              <>
                <path
                  d={linha('saidas')}
                  fill="none"
                  stroke="var(--color-brand-secondary)"
                  strokeWidth="2"
                  strokeOpacity="0.7"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={linha('entradas')}
                  fill="none"
                  stroke="var(--color-brand-primary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
          </svg>
          {!hidden && p && (
            <>
              <Ponto x={x(sel)} y={y(p.entradas)} className="bg-brand-primary" />
              <Ponto x={x(sel)} y={y(p.saidas)} className="bg-brand-secondary" />
            </>
          )}
        </div>
      </div>
      <figcaption className="flex gap-2">
        <span aria-hidden className="w-14 shrink-0" />
        <span className="relative h-7 min-w-0 flex-1">
          {pontos.map((pt, i) => (
            <button
              key={pt.rotulo}
              type="button"
              aria-pressed={i === sel}
              aria-label={
                hidden
                  ? `${pt.rotulo}, valores ocultos`
                  : `${pt.rotulo}: entradas ${formatBRL(pt.entradas)}, saídas ${formatBRL(pt.saidas)}`
              }
              onClick={() => onSelect(i)}
              style={{ left: `${x(i)}%` }}
              className={cn(
                'absolute -translate-x-1/2 rounded-sm px-1 text-caption focus-visible:outline-2 focus-visible:outline-line-focus',
                i === sel
                  ? 'font-bold text-brand-primary'
                  : 'text-content-secondary hover:text-content',
              )}
            >
              {pt.rotulo}
            </button>
          ))}
        </span>
      </figcaption>
    </figure>
  )
}

function Ponto({ x, y, className }: { x: number; y: number; className: string }) {
  return (
    <span
      aria-hidden
      style={{ left: `${x}%`, top: `${y}%` }}
      className={cn(
        'absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-light',
        className,
      )}
    />
  )
}

function Total({
  icon: Icon,
  label,
  tone,
  children,
}: {
  icon: typeof ArrowUpDown
  label: string
  tone: string
  children: ReactNode
}) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-md bg-surface-raised px-3 py-2.5">
      <dt className={cn('flex items-center', tone)}>
        <Icon aria-hidden className="size-4" />
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="text-label font-bold text-content">{children}</dd>
    </div>
  )
}
