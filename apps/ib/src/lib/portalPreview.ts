import { PIX_FEATURES } from '@/features/pix/routes'
import { transferenciaPath } from '@/features/transferencias/comum/rotas'

import { PORTAL_PREVIEW_PATH } from '@ib/tema/preview'

export { PORTAL_PREVIEW_PATH }
export const PREVIEW_ONLY_NOTICE = 'Na prévia é só para olhar'

// A rota da prévia sempre abre em um documento separado, com os próprios módulos em memória.
export const isPortalPreview =
  typeof window !== 'undefined' &&
  (window.location.pathname === PORTAL_PREVIEW_PATH ||
    window.location.pathname.startsWith(`${PORTAL_PREVIEW_PATH}/`))

export const previewAreas = ['home', 'pix', 'transferencias', 'credito', 'ajuda'] as const

export const previewShortcuts = {
  pix: PIX_FEATURES.cobrar.path,
  transferencias: transferenciaPath('ted'),
}

export function isPreviewShortcut(pathname: string) {
  return Object.values(previewShortcuts).includes(pathname)
}

export function isPreviewPage(pathname: string) {
  return (
    isPreviewShortcut(pathname) ||
    previewAreas.some((area) => pathname === (area === 'home' ? '/banco' : `/banco/${area}`))
  )
}
