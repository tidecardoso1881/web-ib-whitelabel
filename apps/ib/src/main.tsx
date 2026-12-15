import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { createAppRouter } from '@/app/router'
import { NavegacaoIB } from '@/config/NavegacaoIB'
import { createPreviewRouter } from '@/features/vitrine/previa/previewRouter'
import { isPortalPreview } from '@/lib/portalPreview'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import '@ib/ui/theme/fonts'
import './index.css'

const router = isPortalPreview ? createPreviewRouter(window.location.pathname) : createAppRouter()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrandProvider persist={!isPortalPreview}>
      <NavegacaoIB>
        <RouterProvider router={router} />
      </NavegacaoIB>
    </BrandProvider>
  </StrictMode>,
)
