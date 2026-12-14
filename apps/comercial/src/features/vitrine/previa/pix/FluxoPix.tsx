import { ArrowDownLeft, ArrowUpDown, ArrowUpRight } from 'lucide-react'
import { ChipGroup } from '@ib/ui/controls/ChipGroup'
import { Money } from '@ib/ui/data/Money'
import { useHideValues } from '@ib/ui/data/hideValues'
import { pix } from '../dados'
import { PainelPix } from './PainelPix'

const periodos = ['1D', '1S', '1M', '3M', '6M', '1A'].map((value) => ({ value, label: value }))
const entradas = pix.fluxo.reduce((total, dia) => total + dia.entrada, 0)
const saidas = pix.fluxo.reduce((total, dia) => total + dia.saida, 0)
const totais = [
  { label: 'Entradas', icon: ArrowDownLeft, valor: entradas, cor: 'text-brand-primary' },
  { label: 'Saídas', icon: ArrowUpRight, valor: saidas, cor: 'text-brand-secondary' },
  { label: 'Saldo', icon: ArrowUpDown, valor: entradas - saidas, cor: 'text-content-secondary' },
]
const eixos = [10000, 8000, 6000, 4000, 2000, 0]
const intervalos = pix.fluxo.length - 1

function Linha({ campo }: { campo: 'entrada' | 'saida' }) {
  const alturas = pix.fluxo.map((dia) => 100 * (1 - dia[campo] / eixos[0]))
  const d = alturas
    .map((y, indice) => {
      const x = indice * 100
      return indice === 0 ? `M0 ${y}` : `C${x - 50} ${alturas[indice - 1]} ${x - 50} ${y} ${x} ${y}`
    })
    .join(' ')
  return (
    <path
      d={d}
      className={campo === 'entrada' ? 'stroke-brand-primary' : 'stroke-brand-secondary opacity-70'}
      fill="none"
      strokeWidth="2"
      vectorEffect="non-scaling-stroke"
    />
  )
}

export function FluxoPix() {
  const oculto = useHideValues()
  return (
    <PainelPix
      titulo="Fluxo de caixa Pix"
      acao={
        <ChipGroup
          label="Período do fluxo de caixa"
          value="1S"
          options={periodos}
          onValueChange={() => {}}
        />
      }
    >
      <figure className="grid grid-cols-[auto_1fr] gap-3 text-caption text-content-secondary">
        <div aria-hidden className="flex h-44 flex-col justify-between text-right">
          {eixos.map((valor) => (
            <span key={valor}>
              {oculto
                ? 'R$ •••'
                : valor.toLocaleString('pt-BR', {
                    notation: 'compact',
                    style: 'currency',
                    currency: 'BRL',
                    maximumFractionDigits: 0,
                  })}
            </span>
          ))}
        </div>
        <svg
          role="img"
          aria-label="Entradas e saídas por Pix na semana"
          viewBox={`0 0 ${100 * intervalos} 100`}
          preserveAspectRatio="none"
          className="h-44 w-full overflow-visible px-3 py-2"
        >
          {pix.fluxo.map(({ dia }, i) => (
            <line
              key={dia}
              x1={100 * i}
              x2={100 * i}
              y2="100"
              strokeDasharray="4 4"
              className="stroke-line-subtle"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {!oculto && (
            <>
              <Linha campo="saida" />
              <Linha campo="entrada" />
            </>
          )}
        </svg>
        <figcaption className="col-start-2 flex justify-between">
          {pix.fluxo.map(({ dia }) => (
            <span key={dia}>{dia}</span>
          ))}
        </figcaption>
      </figure>
      <dl className="grid grid-cols-3 gap-3">
        {totais.map(({ label, icon: Icon, valor, cor }) => (
          <div
            key={label}
            className="flex items-center justify-center gap-2 rounded-md bg-surface-raised py-2.5 text-label font-bold"
          >
            <dt className={cor}>
              <Icon className="size-4" aria-hidden />
              <span className="sr-only">{label}</span>
            </dt>
            <dd>
              <Money value={valor} />
            </dd>
          </div>
        ))}
      </dl>
    </PainelPix>
  )
}
