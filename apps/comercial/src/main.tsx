import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { RootLayout } from '@ib/ui/layout/RootLayout'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import '@ib/ui/theme/fonts'
import { LandingPage } from '@/features/vitrine/LandingPage'
import { BrandEditor } from '@/features/vitrine/editor/BrandEditor'
import './index.css'

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'montar', element: <BrandEditor /> },
    ],
  },
])

const root = document.getElementById('root')
if (!root) throw new Error('Elemento raiz do Comercial ausente')

createRoot(root).render(
  <StrictMode>
    <BrandProvider>
      <RouterProvider router={router} />
    </BrandProvider>
  </StrictMode>,
)
