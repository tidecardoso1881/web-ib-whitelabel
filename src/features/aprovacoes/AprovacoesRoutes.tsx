import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'

export function AprovacoesPage() {
  return <AreaEmConstrucao titulo="Aprovações" />
}

export const aprovacoesRoutes: RouteObject = {
  path: 'aprovacoes',
  element: <AprovacoesPage />,
}
