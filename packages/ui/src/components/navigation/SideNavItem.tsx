import { Lock } from 'lucide-react'
import type { ComponentType, SVGProps } from 'react'
import { cn } from '@ib/ui/lib/cn'

export type NavIcon = ComponentType<SVGProps<SVGSVGElement>>

export interface SideNavItemProps {
  icon: NavIcon
  label: string
  /** Menu aberto (ícone + texto) ou recolhido (só ícone, texto aparece ao passar o mouse). */
  expanded?: boolean
  /** Página atual. */
  active?: boolean
  onClick?: () => void
  /** Recurso fora da demonstração: continua clicável, mas com cadeado e aviso para o leitor de tela. */
  locked?: boolean
  /** Só para o catálogo: mostra o estado "passar o mouse" parado. */
  preview?: 'hover'
}

/**
 * Item do menu lateral, como os componentes "Menu - <épico>" do Figma.
 * Recolhido: ícone; ao passar o mouse, quadro atrás do ícone, ícone na cor da marca e o nome
 * num balão ao lado. Selecionado: quadro e cor da marca. Aberto: ícone e nome; selecionado
 * ganha um fundo que envolve os dois.
 */
export function SideNavItem({
  icon: Icon,
  label,
  expanded = false,
  active = false,
  onClick,
  locked = false,
  preview,
}: SideNavItemProps) {
  const accessibleName = locked ? `${label} (bloqueado na demonstração)` : label
  const hot = preview === 'hover'
  const accent = active || hot

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={accessibleName}
        aria-current={active ? 'page' : undefined}
        className="group relative flex size-10 items-center justify-center rounded-md"
      >
        <span
          className={cn(
            'flex size-9 items-center justify-center rounded-md transition-colors duration-(--ib-duration-fast)',
            accent
              ? 'bg-surface-raised text-brand-primary'
              : 'text-content group-hover:bg-surface-raised group-hover:text-brand-primary group-focus-visible:bg-surface-raised group-focus-visible:text-brand-primary',
          )}
        >
          <Icon aria-hidden className="size-5" />
        </span>
        {locked && (
          <Lock
            aria-hidden
            className="absolute right-0 bottom-0 size-3.5 rounded-full bg-surface p-0.5 text-content-secondary"
          />
        )}
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute top-1/2 left-full z-20 ml-3 -translate-y-1/2 rounded-md bg-app px-3 py-2 text-detail whitespace-nowrap text-content shadow-md transition-opacity duration-(--ib-duration-fast)',
            hot
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
          )}
        >
          {accessibleName}
        </span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={locked ? accessibleName : undefined}
      className={cn(
        'group flex h-10 w-full items-center gap-3 rounded-md pr-3 text-left transition-colors duration-(--ib-duration-fast)',
        active && 'bg-surface-raised',
      )}
    >
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-md',
          !active && 'bg-surface',
          accent ? 'text-brand-primary' : 'text-content group-hover:text-brand-primary',
        )}
      >
        <Icon aria-hidden className="size-5" />
      </span>
      <span
        className={cn(
          // 16px regular: o item ativo se destaca pelo fundo, não pelo negrito.
          'text-button leading-tight',
          hot ? 'text-brand-primary' : 'text-content group-hover:text-brand-primary',
        )}
      >
        {label}
      </span>
      {locked && <Lock aria-hidden className="ml-auto size-4 shrink-0 text-content-secondary" />}
    </button>
  )
}
