import { createMemoryRouter, Navigate } from 'react-router'
import { RecursoGuard } from '@/config/RecursoGuard'
import { CartoesPage } from '@/features/cartoes/empresa/CartoesPage'
import { PainelCobrancaPage } from '@/features/cobranca/painel/PainelCobrancaPage'
import { ExtratoPage } from '@/features/extrato/ExtratoPage'
import { HomePage } from '@/features/home/HomePage'
import { PixHomePage } from '@/features/pix/inicio/PixHomePage'
import { PixLayout } from '@/features/pix/PixLayout'
import { PORTAL_PREVIEW_PATH, previewAreas } from '@/lib/portalPreview'
import { PreviewPortalLayout } from './PreviewPortalLayout'
import { PreviewUnavailable } from './PreviewUnavailable'

const pages = {
  home: <HomePage />,
  pix: <PixHomePage />,
  extrato: <ExtratoPage />,
  cobranca: <PainelCobrancaPage />,
  cartoes: <CartoesPage />,
}

/** Reusa os endereços internos do banco sem alterar a URL ou o histórico do editor. */
export function createPreviewRouter(pathname: string) {
  const home = `${PORTAL_PREVIEW_PATH}/banco`
  const initialEntry = pathname === home || pathname.startsWith(`${home}/`) ? pathname : home
  return createMemoryRouter(
    [
      {
        path: '/banco',
        element: (
          <RecursoGuard id="vitrine.previa-portal">
            <PreviewPortalLayout />
          </RecursoGuard>
        ),
        children: [
          { index: true, element: pages.home },
          ...previewAreas
            .filter((area) => area !== 'home')
            .map((area) => ({
              path: area,
              element: area === 'pix' ? <PixLayout /> : undefined,
              children: [{ index: true, element: pages[area] }],
            })),
          { path: 'em-breve/:area', element: <PreviewUnavailable /> },
          { path: ':area/*', element: <PreviewUnavailable /> },
        ],
      },
      { path: '*', element: <Navigate replace to="/banco" /> },
    ],
    { basename: PORTAL_PREVIEW_PATH, initialEntries: [initialEntry] },
  )
}
