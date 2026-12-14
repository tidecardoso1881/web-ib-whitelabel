import type { MouseEvent, SyntheticEvent } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useToast } from '@/components/feedback/toastContext'
import {
  isPreviewPage,
  isPreviewShortcut,
  PORTAL_PREVIEW_PATH,
  PREVIEW_ONLY_NOTICE,
} from '@/lib/portalPreview'

export function PreviewOutlet() {
  const toast = useToast()
  const { pathname } = useLocation()

  function showNotice(event: SyntheticEvent) {
    event.preventDefault()
    event.stopPropagation()
    if (event.type !== 'auxclick') toast({ title: PREVIEW_ONLY_NOTICE })
  }

  function handleAction(event: MouseEvent) {
    if (!(event.target instanceof Element)) return
    const control = event.target.closest('a[href], button')

    if (control instanceof HTMLAnchorElement) {
      const targetPath = control.pathname.slice(PORTAL_PREVIEW_PATH.length)
      const regularClick =
        event.type === 'click' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey
      if (
        regularClick &&
        pathname !== '/banco' &&
        control.origin === window.location.origin &&
        control.pathname.startsWith(`${PORTAL_PREVIEW_PATH}/`) &&
        isPreviewPage(targetPath)
      ) {
        return
      }
      showNotice(event)
    } else if (control instanceof HTMLButtonElement) {
      // Os atalhos liberados navegam. Campos do formulário e a FAQ só mudam a exibição local.
      const shortcut = control.dataset.previewShortcut
      if (shortcut && isPreviewShortcut(shortcut)) return
      if (control.form && control.matches('[role="combobox"], [role="radio"]')) return
      if (
        pathname === '/banco/ajuda' &&
        (control.hasAttribute('aria-expanded') || control.closest('[role="search"]'))
      ) {
        return
      }
      showNotice(event)
    }
  }

  return (
    <div
      className="flex flex-1 flex-col"
      onClickCapture={handleAction}
      onAuxClickCapture={handleAction}
      onSubmitCapture={showNotice}
    >
      <Outlet />
    </div>
  )
}
