import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function MulticontasPage() {
  return <AreaEmConstrucao titulo="Multicontas" />
}

export const multicontasRoutes: RouteObject = {
  path: 'multicontas',
  element: <MulticontasPage />,
}
