import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'
import { transferenciasArea } from './comum/rotas'
import { FavorecidosPage } from './favorecidos/FavorecidosPage'
import { PainelPage } from './painel/PainelPage'
import { BoletoPagamento } from './pagar/boleto/BoletoPagamento'
import { ContasTributosPagamento } from './pagar/convenios/ContasTributosPagamento'
import { PagarEntrada } from './pagar/PagarEntrada'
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
      children: [
        // A entrada fica fora da página das abas: com a aba Boleto bloqueada, nenhuma aba desenha o Outlet.
        { index: true, element: <PagarEntrada /> },
        {
          element: <PagarPage />,
          children: [
            { path: 'boleto', element: <BoletoPagamento /> },
            { path: 'convenios', element: <ContasTributosPagamento /> },
          ],
        },
      ],
    },
    {
      path: 'planilha',
      element: <AreaEmConstrucao titulo="Transferir por planilha" area={transferenciasArea} />,
    },
  ],
}
