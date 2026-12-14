import { useBrand } from '@ib/ui/theme/BrandContext'

/** Fundo da aplicação conforme a marca: degradê, cor sólida ou imagem. */
export function AppBackground({ className = 'fixed inset-0 -z-10' }: { className?: string }) {
  const { brand } = useBrand()
  const { style, image } = brand.background

  if (style === 'image' && image) {
    return (
      <div aria-hidden className={`overflow-hidden ${className}`}>
        <img src={image} alt="" className="size-full object-cover" />
        <div className="absolute inset-0 bg-app/70" />
      </div>
    )
  }
  if (style === 'solid') {
    return <div aria-hidden className={`bg-app ${className}`} />
  }
  return <div aria-hidden className={`bg-linear-to-br from-app to-app-end ${className}`} />
}
