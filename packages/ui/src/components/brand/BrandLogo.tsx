import { ImageIcon } from 'lucide-react'
import { useBrand } from '@ib/ui/theme/BrandContext'

interface BrandLogoProps {
  /**
   * auto: escolhe a versão que contrasta com o fundo
   * (negativa no tema escuro ou em `surface="dark"`, normal no claro).
   */
  variant?: 'auto' | 'default' | 'negative' | 'symbol'
  /** Fundo onde o logo está. "auto" segue o tema atual. */
  surface?: 'auto' | 'dark' | 'light'
  className?: string
}

/**
 * Logo da marca atual. Sem imagem enviada, mostra o lugar do logo ("Logo do seu banco"):
 * no internet banking o nome do banco nunca aparece escrito, só o logo.
 */
export function BrandLogo({ variant = 'auto', surface = 'auto', className }: BrandLogoProps) {
  const { brand, theme } = useBrand()
  const onDark = surface === 'auto' ? theme === 'dark' : surface === 'dark'
  const { logo } = brand
  const name = brand.name.trim() || 'Logo do seu banco'

  let src: string | undefined
  if (variant === 'symbol') src = logo.symbol ?? logo.default ?? logo.negative
  else if (variant === 'default') src = logo.default ?? logo.negative
  else if (variant === 'negative') src = logo.negative ?? logo.default
  else src = onDark ? (logo.negative ?? logo.default) : (logo.default ?? logo.negative)

  if (src) {
    return <img src={src} alt={name} className={className} draggable={false} />
  }

  const color = onDark ? 'text-content' : 'text-content-on-light'
  if (variant === 'symbol') {
    return (
      <span
        role="img"
        aria-label={name}
        className={`inline-grid aspect-square place-items-center rounded-lg border border-dashed border-current ${color} ${className ?? ''}`}
      >
        <ImageIcon aria-hidden className="size-1/2" />
      </span>
    )
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={`inline-flex h-auto! w-fit max-w-none! shrink-0 items-center justify-center gap-2 rounded-md border border-dashed border-current px-3 py-1.5 text-detail leading-none whitespace-nowrap opacity-80 ${color} ${className ?? ''}`}
    >
      <ImageIcon aria-hidden className="size-4" />
      Logo do seu banco
    </span>
  )
}
