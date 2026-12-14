import type { RouteObject } from 'react-router'
import { AjudaPage } from './AjudaPage'

export { AjudaPage }

/** Rota de /banco/ajuda (P11). O bloqueio da demonstração vem do `RecursoPorRota` do router. */
export const ajudaRoutes: RouteObject = {
  path: 'ajuda',
  element: <AjudaPage />,
}
