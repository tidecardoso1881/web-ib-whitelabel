import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function AjudaPage() {
  return <AreaEmConstrucao titulo="Ajuda" />
}

export const ajudaRoutes: RouteObject = {
  path: 'ajuda',
  element: <AjudaPage />,
}
