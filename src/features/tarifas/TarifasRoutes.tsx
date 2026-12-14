import type { RouteObject } from 'react-router'
import { TarifasPage } from './TarifasPage'

export { TarifasPage }

/** Rota de /banco/tarifas (P11). O bloqueio da demonstração vem do `RecursoPorRota` do router. */
export const tarifasRoutes: RouteObject = {
  path: 'tarifas',
  element: <TarifasPage />,
}
