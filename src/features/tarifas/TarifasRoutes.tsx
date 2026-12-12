import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function TarifasPage() {
  return <AreaEmConstrucao titulo="Tarifas" />
}

export const tarifasRoutes: RouteObject = {
  path: 'tarifas',
  element: <TarifasPage />,
}
