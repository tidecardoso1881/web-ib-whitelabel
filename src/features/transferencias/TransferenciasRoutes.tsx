import { Navigate, type RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'
import { transferenciasArea } from './comum/rotas'
import { FavorecidosPage } from './favorecidos/FavorecidosPage'
import { PainelPage } from './painel/PainelPage'
import { BoletoPagamento } from './pagar/boleto/BoletoPagamento'
import { ContasTributosPagamento } from './pagar/convenios/ContasTributosPagamento'
import { PagarPage } from './pagar/PagarPage'
import { TedPage } from './ted/TedPage'
import { TefPage } from './tef/TefPage'

export function TransferenciasPage() {
  return <PainelPage />
}

export { TedPage, TefPage }

export const transferenciasRoutes: RouteObject = {
  path: 'transferencias',
  children: [
    { index: true, element: <TransferenciasPage /> },
    { path: 'ted', element: <TedPage /> },
    { path: 'tef', element: <TefPage /> },
    { path: 'favorecidos', element: <FavorecidosPage /> },
    {
      path: 'pagar',
      element: <PagarPage />,
      children: [
        { index: true, element: <Navigate to="boleto" replace /> },
        { path: 'boleto', element: <BoletoPagamento /> },
        { path: 'convenios', element: <ContasTributosPagamento /> },
      ],
    },
    {
      path: 'planilha',
      element: <AreaEmConstrucao titulo="Transferir por planilha" area={transferenciasArea} />,
    },
  ],
}
