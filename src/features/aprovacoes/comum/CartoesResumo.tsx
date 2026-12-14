import { Money } from '@/components/data/Money'
import { cn } from '@/lib/cn'
import type { Pendencia, TipoPendencia } from '@/servicos/contratos/aprovacoes'
import { resumirPendencias, tiposTransferencias } from './resumo'

interface CartoesResumoProps {
  pendencias: Pendencia[]
  tipo: TipoPendencia | null
  onChange: (tipo: TipoPendencia | null) => void
}

export function CartoesResumo({ pendencias, tipo, onChange }: CartoesResumoProps) {
  return (
    <div
      role="group"
      aria-label="Filtrar pendências por tipo"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
    >
      {tiposTransferencias.map((canal) => {
        const { quantidade, valor } = resumirPendencias(pendencias, canal)
        const ativo = canal === tipo
        return (
          <button
            key={canal}
            type="button"
            aria-pressed={ativo}
            onClick={() => onChange(ativo ? null : canal)}
            className={cn(
              'flex min-w-0 flex-col gap-1 rounded-lg border bg-surface p-3 text-left shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus',
              ativo ? 'border-brand-primary' : 'border-line-subtle hover:border-brand-primary',
            )}
          >
            <span className={cn('text-label', ativo ? 'text-brand-primary' : 'text-content')}>
              {canal}
            </span>
            <span className="text-detail text-content-secondary">
              {quantidade} {quantidade === 1 ? 'pendência' : 'pendências'}
            </span>
            <Money value={valor} className="text-body break-words text-content" />
          </button>
        )
      })}
    </div>
  )
}
