import type { RouteObject } from 'react-router'
import { PixEmBreve } from './components/PixEmBreve'
import { PixLayout } from './PixLayout'
import { AgendadoPage } from './agendado/AgendadoPage'
import { ChavesPage } from './chaves/ChavesPage'
import { CobrarPage } from './cobrar/CobrarPage'
import { PixHomePage } from './inicio/PixHomePage'
import { LerQrPage } from './ler-qr/LerQrPage'
import { PagarPage } from './pagar/PagarPage'
import { ExtratoPixPage } from './extrato/ExtratoPixPage'
import { DevolverPixPage } from './devolver/DevolverPixPage'
import { DEVOLVER_PIX_ROUTE } from './routes'

/**
 * Rotas do Pix, filhas de /banco. Já registradas: cada agente só troca o conteúdo da
 * página da sua pasta, sem mexer aqui nem no router da aplicação.
 */
export const pixRoutes: RouteObject = {
  path: 'pix',
  element: <PixLayout />,
  children: [
    { index: true, element: <PixHomePage /> },
    { path: 'pagar', element: <PagarPage /> },
    { path: 'ler-qr', element: <LerQrPage /> },
    { path: 'cobrar', element: <CobrarPage /> },
    { path: 'chaves', element: <ChavesPage /> },
    { path: 'agendado', element: <AgendadoPage /> },
    { path: 'extrato', element: <ExtratoPixPage /> },
    { path: DEVOLVER_PIX_ROUTE, element: <DevolverPixPage /> },
    // Atalhos do protótipo sem feature nesta rodada.
    { path: 'automatico', element: <PixEmBreve feature="automatico" /> },
    { path: 'planilha', element: <PixEmBreve feature="planilha" /> },
    { path: 'favorecidos', element: <PixEmBreve feature="favorecidos" /> },
  ],
}
