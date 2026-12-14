import type { ButtonHTMLAttributes, ComponentType, ReactNode, SVGProps } from 'react'
import { Spinner } from '@/components/ui/Spinner'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'
export type ButtonSize = 'md' | 'sm'
type Icon = ComponentType<SVGProps<SVGSVGElement>>

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode
  /**
   * primary: preenchido na cor da marca (ação principal da tela).
   * secondary: contorno na cor da marca (padrão do Figma "Botão").
   * ghost: só texto, para ações de menor peso.
   */
  variant?: ButtonVariant
  /** md: 40 px (padrão). sm: 32 px, para tabelas, filtros e cartões. */
  size?: ButtonSize
  /** Ícone à esquerda do texto. */
  icon?: Icon
  /** Ícone à direita do texto (ex.: seta de avançar). */
  iconEnd?: Icon
  /** Mostra o indicador de carregando, troca o texto e bloqueia novos cliques. */
  loading?: boolean
  /** Texto enquanto carrega. Padrão: o próprio texto do botão. */
  loadingText?: ReactNode
  /** Só para o catálogo: mostra o estado "passar o mouse" parado. */
  preview?: 'hover'
}

/**
 * Só o brilho (sombra) e a borda animam. A cor do texto e o fundo trocam de uma vez: o degradê do
 * hover é uma imagem de fundo e não anima, então, se o texto animasse, ao passar ou tirar o mouse
 * ele ficaria uns 100 ms claro sobre fundo claro (ou cinza sobre o degradê), sem contraste (o axe
 * pegava isso de vez em quando nos botões do comprovante). Assim todo quadro tem texto e fundo
 * do mesmo estado.
 */
const base =
  'relative inline-flex shrink-0 items-center justify-center gap-2.5 rounded-md whitespace-nowrap transition-[box-shadow,border-color] duration-(--ib-duration-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-progress'

const sizes: Record<ButtonSize, string> = {
  md: 'h-control-md text-button',
  sm: 'h-control-sm px-3 text-detail',
}

/** Passar o mouse nos botões de marca: degradê com brilho, como no Figma. */
const hoverAction =
  'enabled:hover:border-transparent enabled:hover:bg-linear-to-l enabled:hover:from-brand-action enabled:hover:to-brand-gradient-to enabled:hover:text-on-action enabled:hover:shadow-glow'
const forcedHover =
  'border-transparent bg-linear-to-l from-brand-action to-brand-gradient-to text-on-action shadow-glow'

const variants: Record<ButtonVariant, { rest: string; hover: string }> = {
  primary: {
    rest: `border border-brand-fill bg-brand-fill text-on-brand ${hoverAction}`,
    hover: `border ${forcedHover}`,
  },
  secondary: {
    rest: `border border-brand-primary text-content ${hoverAction} aria-pressed:border-brand-fill aria-pressed:bg-brand-fill aria-pressed:text-on-brand`,
    hover: `border ${forcedHover}`,
  },
  ghost: {
    rest: 'border border-transparent text-brand-primary enabled:hover:bg-brand-primary-subtle',
    hover: 'border border-transparent bg-brand-primary-subtle text-brand-primary',
  },
}

const iconSize: Record<ButtonSize, string> = { md: 'size-5', sm: 'size-4' }

/** Botão do portal, seguindo o componente "Botão" do Figma. */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: IconStart,
  iconEnd: IconEnd,
  loading = false,
  loadingText,
  preview,
  className,
  disabled,
  type = 'button',
  onClick,
  ...rest
}: ButtonProps) {
  const v = variants[variant]
  return (
    <button
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      // Carregando: ignora o clique, inclusive o envio de formulário de um botão submit.
      onClick={loading ? (e) => e.preventDefault() : onClick}
      className={cn(
        base,
        sizes[size],
        preview === 'hover' ? v.hover : v.rest,
        size === 'md' && (IconStart || IconEnd || loading ? 'px-8' : 'px-10'),
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Spinner size={size === 'md' ? 'md' : 'sm'} label={null} />
      ) : (
        IconStart && <IconStart aria-hidden className={iconSize[size]} />
      )}
      {loading ? (loadingText ?? children) : children}
      {!loading && IconEnd && <IconEnd aria-hidden className={iconSize[size]} />}
    </button>
  )
}
