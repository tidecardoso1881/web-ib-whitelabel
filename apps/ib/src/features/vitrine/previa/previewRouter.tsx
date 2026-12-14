import { createMemoryRouter, Navigate } from 'react-router'
import { RecursoGuard } from '@/config/RecursoGuard'
import { AjudaPage } from '@/features/ajuda/AjudaPage'
import { OfertasPage } from '@/features/credito/ofertas/OfertasPage'
import { HomePage } from '@/features/home/HomePage'
import { CobrarPage } from '@/features/pix/cobrar/CobrarPage'
import { PixHomePage } from '@/features/pix/inicio/PixHomePage'
import { PixLayout } from '@/features/pix/PixLayout'
import { PainelPage } from '@/features/transferencias/painel/PainelPage'
import { TedPage } from '@/features/transferencias/ted/TedPage'
import { PORTAL_PREVIEW_PATH, previewAreas, previewShortcuts } from '@/lib/portalPreview'
import { PreviewPortalLayout } from './PreviewPortalLayout'
import { PreviewUnavailable } from './PreviewUnavailable'

const pages = {
  pix: <PixHomePage />,
  transferencias: <PainelPage />,
  credito: <OfertasPage />,
  ajuda: <AjudaPage />,
}

const shortcutPages = {
  pix: { path: previewShortcuts.pix, element: <CobrarPage /> },
  transferencias: { path: previewShortcuts.transferencias, element: <TedPage /> },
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
          { index: true, element: <HomePage /> },
          ...previewAreas
            .filter((area) => area !== 'home')
            .map((area) => ({
              path: area,
              element: area === 'pix' ? <PixLayout /> : undefined,
              children: [
                { index: true, element: pages[area] },
                ...(area === 'pix' || area === 'transferencias' ? [shortcutPages[area]] : []),
              ],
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
