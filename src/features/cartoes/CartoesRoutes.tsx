import type { RouteObject } from 'react-router'
import { CartaoPage } from './cartao/CartaoPage'
import { CartoesPage } from './empresa/CartoesPage'

/**
 * Rotas de /banco/cartoes (P09): a visão master e o cartão (/banco/cartoes/:id). O bloqueio
 * da demonstração vem do `RecursoPorRota` do router (id `cartoes`, que cobre as duas).
 */
export const cartoesRoutes: RouteObject = {
  path: 'cartoes',
  children: [
    { index: true, element: <CartoesPage /> },
    { path: ':id', element: <CartaoPage /> },
  ],
}
