import { dominantColors } from '@ib/tema'

/**
 * Lê a imagem num canvas pequeno e devolve as cores dominantes.
 * Fica no IB porque usa o navegador (Image e canvas); a conta das cores, `dominantColors`,
 * está no pacote @ib/tema, que não pode usar o DOM.
 */
export async function extractColors(src: string): Promise<string[]> {
  const img = new Image()
  img.decoding = 'async'
  img.src = src
  await img.decode()
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.drawImage(img, 0, 0, size, size)
  return dominantColors(ctx.getImageData(0, 0, size, size).data)
}
