import type { RouteObject } from 'react-router'
import { LimitesPage } from './LimitesPage'

export { LimitesPage }

/** Rota de /banco/limites (P11). O bloqueio da demonstração vem do `RecursoPorRota` do router. */
export const limitesRoutes: RouteObject = {
  path: 'limites',
  element: <LimitesPage />,
}
