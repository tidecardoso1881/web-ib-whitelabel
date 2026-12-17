import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { ScreenSizeGuard } from '@ib/ui/layout/ScreenSizeGuard'
import '@ib/ui/theme/fonts'
import './index.css'
import { Retaguarda } from './Retaguarda'

const root = document.getElementById('root')
if (!root) throw new Error('Elemento raiz da retaguarda ausente')
createRoot(root).render(
  <StrictMode>
    <BrandProvider>
      <ScreenSizeGuard>
        <Retaguarda />
      </ScreenSizeGuard>
    </BrandProvider>
  </StrictMode>,
)
