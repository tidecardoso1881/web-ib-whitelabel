import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { router } from '@/app/router'
import { BrandProvider } from '@/theme/BrandProvider'
import '@/theme/fonts'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrandProvider>
      <RouterProvider router={router} />
    </BrandProvider>
  </StrictMode>,
)
