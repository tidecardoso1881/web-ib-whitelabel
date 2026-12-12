import { AreaEmConstrucao } from '@/components/layout/AreaLayout'
import { PIX_BASE, PIX_FEATURES } from '../routes'

export function ExtratoPixPage() {
  return (
    <AreaEmConstrucao titulo={PIX_FEATURES.extrato.title} area={{ label: 'Pix', to: PIX_BASE }} />
  )
}
