import type { MouseEvent } from 'react'
import { Outlet } from 'react-router'
import { useToast } from '@/components/feedback/toastContext'
import { isPreviewPage, PORTAL_PREVIEW_PATH, PREVIEW_ONLY_NOTICE } from '@/lib/portalPreview'

export function PreviewOutlet() {
  const toast = useToast()

  function handleLink(event: MouseEvent) {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null
    if (!(link instanceof HTMLAnchorElement)) return
    if (
      link.origin === window.location.origin &&
      link.pathname.startsWith(`${PORTAL_PREVIEW_PATH}/`) &&
      isPreviewPage(link.pathname.slice(PORTAL_PREVIEW_PATH.length))
    ) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    if (event.type === 'click') toast({ title: PREVIEW_ONLY_NOTICE })
  }

  return (
    <div
      className="flex flex-1 flex-col"
      onClickCapture={handleLink}
      onAuxClickCapture={handleLink}
    >
      <Outlet />
    </div>
  )
}
