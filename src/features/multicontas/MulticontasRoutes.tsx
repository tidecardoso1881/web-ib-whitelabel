import type { RouteObject } from 'react-router'
import { MulticontasPage } from './MulticontasPage'

export { MulticontasPage }

/** Rota de /banco/multicontas (P12). O bloqueio da demonstração vem do `RecursoPorRota` do router. */
export const multicontasRoutes: RouteObject = {
  path: 'multicontas',
  element: <MulticontasPage />,
}
