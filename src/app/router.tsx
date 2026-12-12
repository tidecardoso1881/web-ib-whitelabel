import { createBrowserRouter } from 'react-router'
import { RootLayout } from '@/app/RootLayout'
import { CatalogPage } from '@/features/catalog/CatalogPage'
import { ThemeLab } from '@/features/theme-lab/ThemeLab'
import { ComingSoonPage } from '@/features/vitrine/ComingSoonPage'
import { LandingPage } from '@/features/vitrine/LandingPage'
import { BrandEditor } from '@/features/vitrine/editor/BrandEditor'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'montar', element: <BrandEditor /> },
      {
        path: 'entrar',
        element: (
          <ComingSoonPage
            title="O login chega no próximo passo"
            text="Sua marca já está salva. A tela de login com ela é o próximo épico da demonstração."
          />
        ),
      },
      { path: 'tema', element: <ThemeLab /> },
      { path: 'componentes', element: <CatalogPage /> },
    ],
  },
])
