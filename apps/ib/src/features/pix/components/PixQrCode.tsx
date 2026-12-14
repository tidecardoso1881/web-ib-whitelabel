import QRCode from 'qrcode'
import { useMemo } from 'react'
import { cn } from '@ib/ui/lib/cn'

/**
 * Desenha o QR Code de um BR Code (copia e cola) em SVG, com quadrados escuros sobre
 * fundo claro em qualquer tema, para qualquer leitor conseguir ler. Sem imagem externa.
 */
export function PixQrCode({
  payload,
  label = 'QR Code do Pix',
  className,
}: {
  payload: string
  label?: string
  className?: string
}) {
  const qr = useMemo(() => QRCode.create(payload, { errorCorrectionLevel: 'M' }), [payload])
  const size = qr.modules.size
  const quiet = 4
  const cells: string[] = []
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (qr.modules.get(x, y)) cells.push(`M${x + quiet} ${y + quiet}h1v1h-1z`)
    }
  }
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size + quiet * 2} ${size + quiet * 2}`}
      shapeRendering="crispEdges"
      className={cn('rounded-sm bg-light text-content-on-light', className)}
    >
      <path d={cells.join('')} fill="currentColor" />
    </svg>
  )
}
