import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PORTAL_PREVIEW_PATH } from '@/lib/portalPreview'
import { useBrand } from '@ib/ui/theme/BrandContext'
import { PREVIEW_BRAND, PREVIEW_READY, type PreviewMessage } from '../previa/previewMessage'

const CANVAS_WIDTH = 1440
const CANVAS_HEIGHT = 900

export function PortalPreviewFrame({ onlyBackground }: { onlyBackground: boolean }) {
  const { brand, theme } = useBrand()
  const frame = useRef<HTMLIFrameElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const element = panel.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const fit = () => setScale(element.clientWidth / CANVAS_WIDTH)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const sendBrand = useCallback(() => {
    const message: PreviewMessage = { type: PREVIEW_BRAND, brand, theme, onlyBackground }
    frame.current?.contentWindow?.postMessage(message, window.location.origin)
  }, [brand, theme, onlyBackground])

  useEffect(() => {
    function onReady(event: MessageEvent<unknown>) {
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data === PREVIEW_READY
      ) {
        sendBrand()
      }
    }
    window.addEventListener('message', onReady)
    sendBrand()
    return () => window.removeEventListener('message', onReady)
  }, [sendBrand])

  return (
    <div
      ref={panel}
      className="ib-brand border-line relative aspect-[8/5] w-full overflow-hidden rounded-lg border"
      style={{ maxWidth: CANVAS_WIDTH }}
    >
      <iframe
        ref={frame}
        title="Prévia do portal"
        src={PORTAL_PREVIEW_PATH}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="absolute top-0 left-0 origin-top-left border-0"
        style={{ transform: `scale(${scale})` }}
        onLoad={sendBrand}
      />
    </div>
  )
}
