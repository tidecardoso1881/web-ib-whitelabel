import { AreaEmConstrucao } from '@/components/layout/AreaLayout'
import { PIX_BASE } from '../routes'

export function DevolverPixPage() {
  return <AreaEmConstrucao titulo="Devolver Pix" area={{ label: 'Pix', to: PIX_BASE }} />
}
