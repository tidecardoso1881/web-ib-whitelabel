import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function ExtratoPage() {
  return <AreaEmConstrucao titulo="Extrato" />
}

export const extratoRoutes: RouteObject = {
  path: 'extrato',
  element: <ExtratoPage />,
}
