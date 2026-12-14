import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { useId } from 'react'
import { Money } from '@/components/data/Money'
import { useHideValues } from '@/components/data/hideValues'
import { EmptyState } from '@/components/feedback/EmptyState'
import type { ResumoCarteira } from '@/servicos/contratos/cobranca'

interface RecebimentosGraficoProps {
  dados: ResumoCarteira['recebidosPorDia']
}

const diaMes = (dia: string) => format(parseISO(dia), 'dd/MM')

export function RecebimentosGrafico({ dados }: RecebimentosGraficoProps) {
  const oculto = useHideValues()
  const tituloId = useId()
  const inicio = dados.at(0)
  const fim = dados.at(-1)

  return (
    <section
      aria-labelledby={tituloId}
      className="flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-4 shadow-card"
    >
      <h2 id={tituloId} className="text-title text-content">
        Recebido por dia
      </h2>
      {oculto ? (
        <p className="text-detail text-content-secondary">Valores ocultos</p>
      ) : inicio && fim ? (
        <GraficoComDados dados={dados} inicio={inicio.dia} fim={fim.dia} />
      ) : (
        <EmptyState title="Nenhum recebimento no período" />
      )}
    </section>
  )
}

interface GraficoComDadosProps extends RecebimentosGraficoProps {
  inicio: string
  fim: string
}

function GraficoComDados({ dados, inicio, fim }: GraficoComDadosProps) {
  const primeiroDia = parseISO(inicio)
  const intervalo = differenceInCalendarDays(parseISO(fim), primeiroDia)
  const maximo = dados.reduce((maior, dado) => Math.max(maior, dado.valor), 1)
  // Coordenadas relativas ao viewBox; a altura do gráfico é definida pelos tokens.
  const larguraBarra = Math.min(32, 576 / (intervalo + 1))
  return (
    <figure className="flex min-w-0 flex-col gap-3">
      <svg
        role="img"
        aria-label="Gráfico de recebimentos por dia"
        viewBox="0 0 640 100"
        preserveAspectRatio="none"
        className="h-28 w-full"
      >
        {[10, 50, 90].map((y) => (
          <line
            key={y}
            x1="0"
            x2="640"
            y1={y}
            y2={y}
            stroke="var(--color-line-subtle)"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {dados.map(({ dia, valor }) => {
          const deslocamento = differenceInCalendarDays(parseISO(dia), primeiroDia)
          const x = intervalo === 0 ? 320 : 32 + (deslocamento * 576) / intervalo
          const altura = (80 * valor) / maximo
          return (
            <rect
              key={dia}
              x={x - larguraBarra / 2}
              y={90 - altura}
              width={larguraBarra}
              height={altura}
              className="fill-brand-primary"
            />
          )
        })}
      </svg>
      <ul
        className="flex flex-wrap gap-x-4 gap-y-2 text-detail text-content-secondary"
        aria-label="Valores recebidos por dia"
      >
        {dados.map(({ dia, valor }) => (
          <li key={dia} className="flex flex-wrap items-baseline gap-x-1">
            <time dateTime={dia}>{diaMes(dia)}</time>
            <Money value={valor} />
          </li>
        ))}
      </ul>
    </figure>
  )
}
