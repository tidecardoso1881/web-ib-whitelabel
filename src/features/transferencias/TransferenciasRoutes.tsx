import type { RouteObject } from 'react-router'
import { AreaEmConstrucao } from '@/components/layout/AreaLayout'
import { transferenciasArea } from './comum/rotas'
import { FavorecidosPage } from './favorecidos/FavorecidosPage'
import { PainelPage } from './painel/PainelPage'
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
      element: <AreaEmConstrucao titulo="Pagar boleto" area={transferenciasArea} />,
    },
    { path: 'planilha', element: <PlanilhaPage /> },
  ],
}
