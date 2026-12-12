import jsQR from 'jsqr'

/**
 * Lê o texto de um QR Code numa imagem enviada pela pessoa (print ou foto).
 * Tudo acontece no navegador: a imagem não sai do computador.
 * Devolve null se não achar um QR Code legível.
 */
export async function readQrFromImage(file: Blob): Promise<string | null> {
  if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) return null
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    // Arquivo corrompido ou formato que o navegador não abre (HEIC, SVG...).
    return null
  }
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(bitmap, 0, 0, w, h)
    const img = ctx.getImageData(0, 0, w, h)
    return jsQR(img.data, w, h)?.data ?? null
  } catch {
    return null
  } finally {
    bitmap.close()
  }
}
