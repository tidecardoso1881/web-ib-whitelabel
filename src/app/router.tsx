import { createBrowserRouter } from 'react-router'
import { RootLayout } from '@/app/RootLayout'
import { HomePlaceholder } from '@/app/HomePlaceholder'
import { CatalogPage } from '@/features/catalog/CatalogPage'
import { ThemeLab } from '@/features/theme-lab/ThemeLab'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePlaceholder /> },
      { path: 'tema', element: <ThemeLab /> },
      { path: 'componentes', element: <CatalogPage /> },
    ],
  },
])
