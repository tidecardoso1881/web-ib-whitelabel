import type { ButtonHTMLAttributes, ComponentType, Ref, SVGProps } from 'react'
import { cn } from '@ib/ui/lib/cn'

export type IconButtonVariant = 'outline' | 'round' | 'plain'
type Icon = ComponentType<SVGProps<SVGSVGElement>>

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label'
> {
  icon: Icon
  /** Para quem precisa do elemento (ex.: alça de arrastar do dnd-kit). */
  ref?: Ref<HTMLButtonElement>
  /** Nome da ação. Vai para o leitor de tela e aparece num balão ao passar o mouse. */
  label: string
  /**
   * outline: quadrado com contorno da marca (Figma "Botão", ícone).
   * round: círculo discreto, como o "ver detalhes" do Figma.
   * plain: só o ícone, como o "Ícone - botão" do Figma (excluir, editar).
   */
  variant?: IconButtonVariant
  /** Lado em que o balão com o nome aparece. */
  labelSide?: 'top' | 'left' | 'right'
  /** Só para o catálogo: mostra o estado "passar o mouse" parado. */
  preview?: 'hover'
}

const variants: Record<IconButtonVariant, { rest: string; hover: string; icon: string }> = {
  outline: {
    rest: 'size-control-sm rounded-md border border-brand-primary text-content enabled:hover:border-transparent enabled:hover:bg-linear-to-l enabled:hover:from-brand-action enabled:hover:to-brand-gradient-to enabled:hover:text-on-action enabled:hover:shadow-glow aria-pressed:border-brand-fill aria-pressed:bg-brand-fill aria-pressed:text-on-brand',
    hover:
      'size-control-sm rounded-md border border-transparent bg-linear-to-l from-brand-action to-brand-gradient-to text-on-action shadow-glow',
    icon: 'size-4',
  },
  round: {
    rest: 'size-8 rounded-full bg-surface text-content enabled:hover:bg-surface-raised enabled:active:bg-light enabled:active:text-content-on-light aria-pressed:bg-light aria-pressed:text-content-on-light',
    hover: 'size-8 rounded-full bg-surface-raised text-content',
    icon: 'size-4',
  },
  plain: {
    rest: 'size-8 rounded-md text-content enabled:hover:text-brand-primary',
    hover: 'size-8 rounded-md text-brand-primary',
    icon: 'size-5',
  },
}

const sides = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  left: 'top-1/2 right-full mr-2 -translate-y-1/2',
  right: 'top-1/2 left-full ml-2 -translate-y-1/2',
}

/** Botão só com ícone. O nome sempre vai para o leitor de tela e aparece ao passar o mouse. */
export function IconButton({
  icon: Icon,
  label,
  variant = 'outline',
  labelSide = 'top',
  preview,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const v = variants[variant]
  const hot = preview === 'hover'
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        // Só brilho e borda animam; texto e fundo trocam juntos (ver a nota em Button.tsx).
        'group relative inline-flex shrink-0 items-center justify-center transition-[box-shadow,border-color] duration-(--ib-duration-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus disabled:cursor-not-allowed disabled:opacity-50',
        hot ? v.hover : v.rest,
        className,
      )}
      {...rest}
    >
      <Icon aria-hidden className={v.icon} />
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute z-20 rounded-pill bg-light px-3 py-1 text-detail whitespace-nowrap text-content-on-light shadow-sm transition-opacity duration-(--ib-duration-fast)',
          sides[labelSide],
          hot
            ? 'opacity-100'
            : 'opacity-0 group-focus-visible:opacity-100 group-hover:group-enabled:opacity-100',
        )}
      >
        {label}
      </span>
    </button>
  )
}
