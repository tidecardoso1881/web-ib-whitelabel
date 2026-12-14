import { Money } from '@/components/data/Money'
import { Badge } from '@/components/feedback/Badge'
import type { BoletoDda } from '@/servicos/contratos/dda'
import { situacoesDda, valorBoletosDda } from './dda'

interface DdaResumoProps {
  boletos: readonly BoletoDda[]
}

export function DdaResumo({ boletos }: DdaResumoProps) {
  return (
    <section aria-label="Resumo por situação">
      <dl className="flex flex-wrap gap-3">
        {situacoesDda.map(({ value, label, tone }) => {
          const itens = boletos.filter((boleto) => boleto.situacao === value)
          if (value === 'em-aprovacao' && itens.length === 0) return null
          return (
            <div
              key={value}
              className="flex min-w-0 flex-1 basis-36 flex-col gap-2 rounded-lg bg-surface p-4 shadow-card"
            >
              <dt>
                <Badge tone={tone}>{label}</Badge>
              </dt>
              <dd className="flex flex-col gap-1">
                <Money value={valorBoletosDda(itens)} className="text-label font-bold" />
                <span className="text-detail text-content-secondary">
                  {itens.length} {itens.length === 1 ? 'boleto' : 'boletos'}
                </span>
              </dd>
            </div>
          )
        })}
      </dl>
    </section>
  )
}
