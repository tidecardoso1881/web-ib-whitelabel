import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useHideValues } from '@/components/data/hideValues'
import { Money } from '@/components/data/Money'
import { dataConsolidado, type LinhaConsolidado } from './consolidarExtrato'

interface SaldoGraficoProps {
  linhas: LinhaConsolidado[]
}

function legenda(periodo: string) {
  return format(dataConsolidado(periodo), periodo.length === 7 ? 'MMM/yy' : 'dd/MM', {
    locale: ptBR,
  })
}

export function SaldoGrafico({ linhas }: SaldoGraficoProps) {
  const oculto = useHideValues()
  const pontos = linhas
    .flatMap(({ periodo, saldo }) => (saldo === undefined ? [] : [{ periodo, saldo }]))
    .reverse()
  const inicio = pontos.at(0)
  const fim = pontos.at(-1)
  if (!inicio || !fim) return null

  if (oculto) {
    return (
      <p className="rounded-md bg-surface-raised p-4 text-detail text-content-secondary">
        Evolução do saldo · Valores ocultos
      </p>
    )
  }

  const saldos = pontos.map(({ saldo }) => saldo)
  const minimo = Math.min(...saldos)
  const maximo = Math.max(...saldos)
  const amplitude = maximo - minimo
  // Coordenadas no espaço do SVG, independentes do tamanho do cartão.
  const xy = pontos.map(({ saldo }, i) => {
    const x = pontos.length === 1 ? 50 : 2 + (i * 96) / (pontos.length - 1)
    const y = amplitude === 0 ? 25 : 46 - ((saldo - minimo) * 42) / amplitude
    return `${x},${y}`
  })

  return (
    <figure className="flex min-w-0 flex-col gap-3 rounded-md bg-surface-raised p-4">
      <figcaption className="text-label text-content">Evolução do saldo</figcaption>
      <div className="flex gap-3">
        <div className="flex shrink-0 flex-col justify-between text-right text-caption text-content-secondary">
          <Money value={maximo} />
          {amplitude > 0 && <Money value={minimo} />}
        </div>
        <svg
          viewBox="0 0 100 50"
          preserveAspectRatio="none"
          className="h-28 min-w-0 flex-1"
          role="img"
          aria-label="Evolução do saldo"
        >
          {[4, 25, 46].map((y) => (
            <line
              key={y}
              x1="0"
              x2="100"
              y1={y}
              y2={y}
              stroke="var(--color-line-subtle)"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <polyline
            points={pontos.length === 1 ? '48,25 52,25' : xy.join(' ')}
            fill="none"
            stroke="var(--color-brand-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div className="flex justify-between text-caption text-content-secondary">
        <span>{legenda(inicio.periodo)}</span>
        {fim !== inicio && <span>{legenda(fim.periodo)}</span>}
      </div>
    </figure>
  )
}
