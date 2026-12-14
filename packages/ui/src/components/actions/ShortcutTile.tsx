import { Lock } from 'lucide-react'
import {
  useContext,
  type ButtonHTMLAttributes,
  type ComponentType,
  type ReactNode,
  type SVGProps,
} from 'react'
import { cn } from '@ib/ui/lib/cn'
import { NavegacaoContext } from '../navigation/NavegacaoContext'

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
  /**
   * Fundo do atalho. surface (padrão): sobre o fundo da tela. raised: dentro de um cartão,
   * um tom acima e com borda, para não sumir no tema claro (cartão e atalho no mesmo cinza).
   */
  tone?: 'surface' | 'raised'
  /** Recurso fora da demonstração: continua clicável, com cadeado e aviso para o leitor de tela. */
  locked?: boolean
  /** Só para o catálogo: mostra o estado "passar o mouse" parado. */
  preview?: 'hover'
}

/** Atalho em bloco: ícone em cima, nome embaixo (Figma "Atalho"). */
export function ShortcutTile({
  icon: Icon,
  children,
  selected,
  shape = 'square',
  tone = 'surface',
  locked = false,
  preview,
  className,
  type = 'button',
  ...rest
}: ShortcutTileProps) {
  const hot = preview === 'hover'
  // Um aria-label explícito apaga o texto de dentro: o aviso de bloqueio entra nele também.
  const rotulo = rest['aria-label']
  if (locked && rotulo) rest['aria-label'] = `${rotulo} (bloqueado na demonstração)`
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        // Só brilho e borda animam; texto e fundo trocam juntos (ver a nota em Button.tsx).
        'relative flex shrink-0 flex-col items-center justify-center gap-3 rounded-md border p-4 text-center text-button transition-[box-shadow,border-color] duration-(--ib-duration-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus disabled:cursor-not-allowed disabled:opacity-50',
        shape === 'square' ? 'size-35' : 'h-31 w-45',
        selected
          ? 'border-brand-primary bg-transparent text-brand-primary shadow-glow'
          : hot
            ? 'border-transparent bg-surface-raised text-brand-primary'
            : tone === 'raised'
              ? 'border-line-subtle bg-surface-raised text-content enabled:hover:border-brand-primary enabled:hover:text-brand-primary'
              : 'border-transparent bg-surface text-content enabled:hover:bg-surface-raised enabled:hover:text-brand-primary',
        className,
      )}
      {...rest}
    >
      <Icon aria-hidden className="size-6" />
      <span className="leading-tight">{children}</span>
      {locked && (
        <>
          <Lock aria-hidden className="absolute right-2 bottom-2 size-4 text-content-secondary" />
          <span className="sr-only"> (bloqueado na demonstração)</span>
        </>
      )}
    </button>
  )
}

/**
 * Atalho que descobre sozinho, pelo endereço de destino, se o recurso está bloqueado na
 * demonstração (P00b) e mostra o cadeado.
 */
export function ShortcutTileDaRota({ to, ...props }: { to: string } & ShortcutTileProps) {
  const { rotaLiberada, previa } = useContext(NavegacaoContext)
  return (
    <ShortcutTile
      {...props}
      locked={!rotaLiberada(to)}
      disabled={props.disabled || (previa && !previa.incluiPagina(to))}
    />
  )
}
