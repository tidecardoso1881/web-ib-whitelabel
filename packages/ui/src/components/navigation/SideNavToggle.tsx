import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@ib/ui/lib/cn'

export interface SideNavToggleProps {
  expanded: boolean
  onToggle?: () => void
  /** Id do menu que este botão abre e fecha. */
  controls?: string
  /** Só para o catálogo: mostra o estado "passar o mouse" parado. */
  preview?: 'hover'
}

/** Botão redondo "Abrir menu" / "Fechar menu" do pé do menu lateral (Figma: "Menu - Abrir menu"). */
export function SideNavToggle({ expanded, onToggle, controls, preview }: SideNavToggleProps) {
  const hot = preview === 'hover'
  const label = expanded ? 'Fechar' : 'Abrir'
  const Icon = expanded ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls={controls}
      aria-label={`${label} menu`}
      className="group relative flex size-10 items-center justify-center"
    >
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-full bg-surface-raised',
          hot ? 'text-brand-primary' : 'text-content group-hover:text-brand-primary',
        )}
      >
        <Icon aria-hidden className="size-4" />
      </span>
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute top-1/2 left-full z-20 ml-3 -translate-y-1/2 rounded-md bg-app px-3 py-2 text-detail font-bold whitespace-nowrap text-content shadow-md',
          hot ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
        )}
      >
        {label}
      </span>
    </button>
  )
}
