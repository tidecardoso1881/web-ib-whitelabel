import { useBrand } from '@/theme/BrandContext'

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

/** Logo da marca atual. Sem imagem enviada, mostra o nome da marca em texto. */
export function BrandLogo({ variant = 'auto', surface = 'auto', className }: BrandLogoProps) {
  const { brand, theme } = useBrand()
  const onDark = surface === 'auto' ? theme === 'dark' : surface === 'dark'
  const { logo } = brand
  const name = brand.name.trim() || 'Sua marca'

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
        className={`inline-grid aspect-square place-items-center rounded-lg bg-brand-fill font-brand text-title font-bold text-on-brand ${className ?? ''}`}
      >
        {name.charAt(0).toUpperCase()}
      </span>
    )
  }
  return (
    <span className={`inline-flex flex-col leading-none ${color} ${className ?? ''}`}>
      <span className="font-brand text-title font-bold whitespace-nowrap">{name}</span>
      {brand.tagline && <span className="font-brand text-caption">{brand.tagline}</span>}
    </span>
  )
}
