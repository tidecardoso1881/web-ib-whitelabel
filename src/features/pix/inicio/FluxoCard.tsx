import { ArrowDownLeft, ArrowUpRight, Scale } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { ChipGroup } from '@/components/controls/ChipGroup'
import { Money } from '@/components/data/Money'
import { useHideValues } from '@/components/data/hideValues'
import { fluxoPix, type PixPeriodo } from '@/demo/pix'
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

/** Fluxo de caixa do Pix (Figma "Gráfico Fluxo de caixa PIX"): barras de entradas e saídas. */
export function FluxoCard({ accountId }: { accountId: string }) {
  const [periodo, setPeriodo] = useState<PixPeriodo>('1S')
  const hidden = useHideValues()
  const f = fluxoPix(periodo, accountId)
  const max = Math.max(...f.pontos.flatMap((p) => [p.entradas, p.saidas]), 1)
  const n = f.pontos.length
  const slot = 100 / n
  const bar = Math.min(slot * 0.3, 5)
  const h = (v: number) => (v / max) * 54

  return (
    <PixCard title="Fluxo de caixa Pix">
      <ChipGroup
        label="Período do fluxo de caixa"
        options={PERIODOS}
        value={periodo}
        onValueChange={(v) => setPeriodo(v as PixPeriodo)}
      />
      <figure className="flex flex-col gap-2">
        <svg
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          className="h-44 w-full"
          role="img"
          aria-label={
            hidden
              ? `Entradas e saídas por Pix ${NOME[periodo]}, valores ocultos`
              : `Entradas e saídas por Pix ${NOME[periodo]}`
          }
        >
          {[0, 1, 2, 3].map((i) => (
            <line
              key={i}
              x1="0"
              x2="100"
              y1={6 + i * 18}
              y2={6 + i * 18}
              stroke="var(--color-line-subtle)"
              strokeDasharray="1 1"
              strokeWidth="0.3"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {!hidden &&
            f.pontos.map((p, i) => {
              const cx = slot * i + slot / 2
              return (
                <g key={p.rotulo}>
                  <rect
                    x={cx - bar - 0.4}
                    y={60 - h(p.entradas)}
                    width={bar}
                    height={h(p.entradas)}
                    rx="0.6"
                    fill="var(--color-brand-primary)"
                  />
                  <rect
                    x={cx + 0.4}
                    y={60 - h(p.saidas)}
                    width={bar}
                    height={h(p.saidas)}
                    rx="0.6"
                    fill="var(--color-brand-secondary)"
                  />
                </g>
              )
            })}
        </svg>
        <figcaption className="flex justify-around text-caption text-content-secondary">
          {f.pontos.map((p) => (
            <span key={p.rotulo}>{p.rotulo}</span>
          ))}
        </figcaption>
      </figure>
      <dl className="grid grid-cols-3 gap-3">
        <Total icon={ArrowDownLeft} label="Entradas" tone="bg-brand-primary">
          <Money value={f.entradas} />
        </Total>
        <Total icon={ArrowUpRight} label="Saídas" tone="bg-brand-secondary">
          <Money value={f.saidas} />
        </Total>
        <Total icon={Scale} label="Saldo">
          <Money value={f.saldo} />
        </Total>
      </dl>
    </PixCard>
  )
}

function Total({
  icon: Icon,
  label,
  tone,
  children,
}: {
  icon: typeof Scale
  label: string
  tone?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1 rounded-md bg-surface-raised p-3">
      <dt className="flex items-center gap-2 text-caption text-content-secondary">
        {tone ? (
          <span aria-hidden className={`size-2.5 rounded-full ${tone}`} />
        ) : (
          <Icon aria-hidden className="size-3.5" />
        )}
        {label}
      </dt>
      <dd className="text-label font-bold text-content">{children}</dd>
    </div>
  )
}
