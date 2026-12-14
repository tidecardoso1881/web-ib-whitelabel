import type { RouteObject } from 'react-router'
import { FavorecidosPage } from './favorecidos/FavorecidosPage'
import { PainelPage } from './painel/PainelPage'
import { BoletoPagamento } from './pagar/boleto/BoletoPagamento'
import { ContasTributosPagamento } from './pagar/convenios/ContasTributosPagamento'
import { entradaDePagar } from './pagar/entradaDePagar'
import { PagarPage } from './pagar/PagarPage'
import { PlanilhaPage } from './planilha/lote/PlanilhaPage'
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
        // A entrada só redireciona (no loader, sem tela) e fica fora da página das abas: com a aba
        // Boleto bloqueada, nenhuma aba desenha o Outlet.
        { index: true, loader: entradaDePagar },
        {
          element: <PagarPage />,
          children: [
            { path: 'boleto', element: <BoletoPagamento /> },
            { path: 'convenios', element: <ContasTributosPagamento /> },
          ],
        },
      ],
    },
    { path: 'planilha', element: <PlanilhaPage /> },
  ],
}
