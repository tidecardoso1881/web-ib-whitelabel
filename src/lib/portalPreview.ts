export const PORTAL_PREVIEW_PATH = '/previa/portal'
export const PREVIEW_ONLY_NOTICE = 'Na prévia é só para olhar'

// A rota da prévia sempre abre em um documento separado, com os próprios módulos em memória.
export const isPortalPreview =
  typeof window !== 'undefined' &&
  (window.location.pathname === PORTAL_PREVIEW_PATH ||
    window.location.pathname.startsWith(`${PORTAL_PREVIEW_PATH}/`))

export const previewAreas = ['home', 'pix', 'extrato', 'cobranca', 'cartoes'] as const

export function isPreviewPage(pathname: string) {
  return previewAreas.some((area) => pathname === (area === 'home' ? '/banco' : `/banco/${area}`))
}
