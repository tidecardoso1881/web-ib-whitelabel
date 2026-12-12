import type { RouteObject } from 'react-router'
import { CartaoPage } from './cartao/CartaoPage'
import { CartoesPage } from './empresa/CartoesPage'

/**
 * Rotas de /banco/cartoes (P09): a visão master e o cartão (/banco/cartoes/cartao/:id). O bloqueio
 * da demonstração vem do `RecursoPorRota` do router: `cartoes` (visão da empresa) e
 * `cartoes.cartao` (detalhe e gestão), que podem ser bloqueados em separado.
 */
export const cartoesRoutes: RouteObject = {
  path: 'cartoes',
  children: [
    { index: true, element: <CartoesPage /> },
    { path: 'cartao/:id', element: <CartaoPage /> },
  ],
}
