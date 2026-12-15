import { useLayoutEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { BrandBackdrop } from '@ib/ui/brand/BrandBackdrop'
import { PortalLayout } from '@/features/portal/PortalLayout'
import { useBrand } from '@ib/ui/theme/BrandContext'
import { PREVIEW_READY } from '@ib/tema/preview'
import { readPreviewMessage } from './previewMessage'

export function PreviewPortalLayout() {
  const { setBrand, setThemePreference } = useBrand()
  const [onlyBackground, setOnlyBackground] = useState(false)
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useLayoutEffect(() => {
    const { parent, location } = window
    if (parent === window) return

    function onMessage(event: MessageEvent<unknown>) {
      const message = readPreviewMessage(event, location.origin, parent)
      if (!message) return
      setBrand(message.brand)
      setThemePreference(message.theme)
      setOnlyBackground(message.onlyBackground)
    }

    window.addEventListener('message', onMessage)
    parent.postMessage(PREVIEW_READY, location.origin)
    return () => window.removeEventListener('message', onMessage)
  }, [setBrand, setThemePreference])

  return (
    <>
      {onlyBackground && <BrandBackdrop className="fixed inset-0" />}
      <div hidden={onlyBackground}>
        <PortalLayout />
      </div>
    </>
  )
}
