import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function CobrancaPage() {
  return <AreaEmConstrucao titulo="Cobrança" />
}

export const cobrancaRoutes: RouteObject = {
  path: 'cobranca',
  element: <CobrancaPage />,
}
