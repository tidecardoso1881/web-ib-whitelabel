import { Check } from 'lucide-react'
import { ETAPAS, type EtapaCartao } from '@/servicos/contratos/cartoes'
import { cn } from '@/lib/cn'

/**
 * Etapas da entrega de um cartão "A caminho" (Pedido, Produção, Enviado, Entregue), com a
 * atual marcada. O estado vem sempre em texto, não só na cor.
 */
export function EtapasCartao({ etapa }: { etapa: EtapaCartao }) {
  const atual = ETAPAS.findIndex((e) => e.id === etapa)
  return (
    <ol aria-label="Etapas da entrega do cartão" className="flex flex-wrap gap-x-8 gap-y-3">
      {ETAPAS.map((e, i) => {
        const feita = i < atual
        const aqui = i === atual
        return (
          <li
            key={e.id}
            aria-current={aqui ? 'step' : undefined}
            className="flex items-center gap-2 text-detail"
          >
            <span
              aria-hidden
              className={cn(
                'flex size-6 items-center justify-center rounded-full border text-caption font-bold',
                feita && 'border-brand-primary bg-brand-primary text-on-brand',
                aqui && 'border-brand-primary text-brand-primary',
                !feita && !aqui && 'border-line-subtle text-content-secondary',
              )}
            >
              {feita ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={cn(aqui ? 'font-bold text-content' : 'text-content-secondary')}>
              {e.label}
              <span className="sr-only">
                {aqui ? ' (etapa atual)' : feita ? ' (concluída)' : ' (pendente)'}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
