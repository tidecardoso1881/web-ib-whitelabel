import { createBrowserRouter } from 'react-router'
import type { RouteObject } from 'react-router'
import { RootLayout } from '@/app/RootLayout'
import { RecursoPorRota } from '@/config/RecursoGuard'
import { AdminRecursosRoute } from '@/features/admin/AdminRecursosRoute'
import { CatalogPage } from '@/features/catalog/CatalogPage'
import { ThemeLab } from '@/features/theme-lab/ThemeLab'
import { AccountPicker } from '@/features/acesso/AccountPicker'
import { ForgotPassword } from '@/features/acesso/ForgotPassword'
import { LoginScreen } from '@/features/acesso/LoginScreen'
import { ComingSoonArea } from '@/features/portal/ComingSoonArea'
import { HomePage } from '@/features/home/HomePage'
import { TransactionDetail } from '@/features/comprovante/TransactionDetail'
import { PortalLayout } from '@/features/portal/PortalLayout'
import { pixRoutes } from '@/features/pix/PixRoutes'
import { ajudaRoutes } from '@/features/ajuda/AjudaRoutes'
import { aprovacoesRoutes } from '@/features/aprovacoes/AprovacoesRoutes'
import { cartoesRoutes } from '@/features/cartoes/CartoesRoutes'
import { cobrancaRoutes } from '@/features/cobranca/CobrancaRoutes'
import { contaRoutes } from '@/features/conta/ContaRoutes'
import { creditoRoutes } from '@/features/credito/CreditoRoutes'
import { extratoRoutes } from '@/features/extrato/ExtratoRoutes'
import { limitesRoutes } from '@/features/limites/LimitesRoutes'
import { multicontasRoutes } from '@/features/multicontas/MulticontasRoutes'
import { tarifasRoutes } from '@/features/tarifas/TarifasRoutes'
import { transferenciasRoutes } from '@/features/transferencias/TransferenciasRoutes'
import { RequireSession } from '@/features/acesso/RequireSession'
import { LandingPage } from '@/features/vitrine/LandingPage'
import { BrandEditor } from '@/features/vitrine/editor/BrandEditor'

const routes: RouteObject[] = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'montar', element: <BrandEditor /> },
      { path: 'entrar', element: <LoginScreen /> },
      {
        path: 'entrar/conta',
        element: (
          <RequireSession needAccount={false}>
            <AccountPicker />
          </RequireSession>
        ),
      },
      { path: 'esqueci-a-senha', element: <ForgotPassword /> },
      {
        path: 'banco',
        element: (
          <RequireSession>
            <PortalLayout />
          </RequireSession>
        ),
        children: [
          { path: 'admin/recursos', element: <AdminRecursosRoute /> },
          {
            // Guarda dos recursos bloqueados da demonstração (P00b): vale para toda rota abaixo.
            element: <RecursoPorRota />,
            children: [
              { index: true, element: <HomePage /> },
              { path: 'em-breve/:area', element: <ComingSoonArea /> },
              pixRoutes,
              extratoRoutes,
              transferenciasRoutes,
              cobrancaRoutes,
              aprovacoesRoutes,
              cartoesRoutes,
              creditoRoutes,
              limitesRoutes,
              tarifasRoutes,
              ajudaRoutes,
              multicontasRoutes,
              contaRoutes,
              { path: 'comprovante/:id', element: <TransactionDetail /> },
              { path: '*', element: <ComingSoonArea /> },
            ],
          },
        ],
      },
      { path: 'tema', element: <ThemeLab /> },
      { path: 'componentes', element: <CatalogPage /> },
    ],
  },
]

export function createAppRouter() {
  return createBrowserRouter(routes)
}
