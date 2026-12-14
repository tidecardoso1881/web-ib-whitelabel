import { Check } from 'lucide-react'
import { cn } from '@ib/ui/lib/cn'
import { etapasEmissao } from './dadosEmissao'

interface StepperEmissaoProps {
  etapa: number
}

export function StepperEmissao({ etapa }: StepperEmissaoProps) {
  return (
    <ol aria-label="Etapas da emissão" className="grid grid-cols-4 gap-2">
      {etapasEmissao.map((rotulo, indice) => (
        <li
          key={rotulo}
          aria-current={indice === etapa ? 'step' : undefined}
          className={cn(
            'flex min-w-0 items-center gap-2 rounded-md border px-2 py-2 text-detail sm:px-3',
            indice === etapa
              ? 'border-brand-primary bg-brand-primary-subtle font-semibold text-content'
              : 'border-line-subtle text-content-secondary',
          )}
        >
          <span aria-hidden className="flex size-6 shrink-0 items-center justify-center">
            {indice < etapa ? <Check className="size-4" /> : indice + 1}
          </span>
          <span className="min-w-0 wrap-break-word">{rotulo}</span>
          {indice < etapa && <span className="sr-only">Concluída</span>}
        </li>
      ))}
    </ol>
  )
}
