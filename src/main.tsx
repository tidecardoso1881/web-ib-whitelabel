import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { createAppRouter } from '@/app/router'
import { createPreviewRouter } from '@/features/vitrine/previa/previewRouter'
import { isPortalPreview } from '@/lib/portalPreview'
import { BrandProvider } from '@/theme/BrandProvider'
import '@/theme/fonts'
import './index.css'

const router = isPortalPreview ? createPreviewRouter(window.location.pathname) : createAppRouter()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrandProvider persist={!isPortalPreview}>
      <RouterProvider router={router} />
    </BrandProvider>
  </StrictMode>,
)
