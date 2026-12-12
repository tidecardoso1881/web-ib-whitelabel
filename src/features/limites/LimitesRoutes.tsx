import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function LimitesPage() {
  return <AreaEmConstrucao titulo="Limites" />
}

export const limitesRoutes: RouteObject = {
  path: 'limites',
  element: <LimitesPage />,
}
