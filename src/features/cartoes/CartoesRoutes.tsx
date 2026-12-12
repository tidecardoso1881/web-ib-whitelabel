import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function CartoesPage() {
  return <AreaEmConstrucao titulo="Cartões" />
}

export const cartoesRoutes: RouteObject = {
  path: 'cartoes',
  element: <CartoesPage />,
}
