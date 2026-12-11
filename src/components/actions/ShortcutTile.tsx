import type { ButtonHTMLAttributes, ComponentType, ReactNode, SVGProps } from 'react'
import { cn } from '@/lib/cn'

type Icon = ComponentType<SVGProps<SVGSVGElement>>

export interface ShortcutTileProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> {
  icon: Icon
  children: ReactNode
  /**
   * Atalho escolhido (Figma "Atalho - Abas": contorno e texto na cor da marca).
   * Quando definido, o atalho funciona como seleção e informa o estado ao leitor de tela.
   */
  selected?: boolean
  /** square: 140 × 140 (atalhos da Home). wide: 180 × 125 (atalhos do Pix). */
  shape?: 'square' | 'wide'
  /** Só para o catálogo: mostra o estado "passar o mouse" parado. */
  preview?: 'hover'
}

/** Atalho em bloco: ícone em cima, nome embaixo (Figma "Atalho"). */
export function ShortcutTile({
  icon: Icon,
  children,
  selected,
  shape = 'square',
  preview,
  className,
  type = 'button',
  ...rest
}: ShortcutTileProps) {
  const hot = preview === 'hover'
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        'flex shrink-0 flex-col items-center justify-center gap-3 rounded-md border p-4 text-center text-button transition-[background-color,border-color,box-shadow,color] duration-(--ib-duration-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus disabled:cursor-not-allowed disabled:opacity-50',
        shape === 'square' ? 'size-35' : 'h-31 w-45',
        selected
          ? 'border-brand-primary bg-transparent text-brand-primary shadow-glow'
          : hot
            ? 'border-transparent bg-surface-raised text-brand-primary'
            : 'border-transparent bg-surface text-content enabled:hover:bg-surface-raised enabled:hover:text-brand-primary',
        className,
      )}
      {...rest}
    >
      <Icon aria-hidden className="size-6" />
      <span className="leading-tight">{children}</span>
    </button>
  )
}
