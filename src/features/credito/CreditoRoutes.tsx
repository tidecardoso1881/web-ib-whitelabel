import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function CreditoPage() {
  return <AreaEmConstrucao titulo="Crédito" />
}

export const creditoRoutes: RouteObject = {
  path: 'credito',
  element: <CreditoPage />,
}
