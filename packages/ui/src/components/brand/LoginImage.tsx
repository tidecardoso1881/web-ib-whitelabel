import { useBrand } from '@ib/ui/theme/BrandContext'
import { BrandArt } from './BrandArt'

/** Imagem do login: a enviada pelo visitante ou, sem ela, a ilustração nas cores da marca. */
export function LoginImage({ className }: { className?: string }) {
  const { brand } = useBrand()
  return brand.login.image ? (
    <img src={brand.login.image} alt="" className={`object-cover ${className ?? ''}`} />
  ) : (
    <BrandArt className={className} />
  )
}
