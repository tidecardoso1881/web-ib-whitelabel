const SVG_PREFIX = 'data:image/svg+xml;base64,'

/** Sinais de código ativo dentro de um SVG: script, eventos, links javascript ou externos. */
const ACTIVE_CONTENT =
  /<script|<foreignobject|\son[a-z]+\s*=|javascript:|(?:xlink:)?href\s*=\s*["']?\s*(?:https?:|\/\/)/i

/**
 * Recusa SVG enviado com código embutido. O logo é exibido em <img>, que já não roda
 * scripts; esta checagem é uma segunda barreira, caso a imagem seja aberta sozinha.
 * Imagens que não são SVG passam direto.
 */
export function isSafeSvgDataUrl(dataUrl: string): boolean {
  if (!dataUrl.startsWith(SVG_PREFIX)) return true
  try {
    return !ACTIVE_CONTENT.test(atob(dataUrl.slice(SVG_PREFIX.length)))
  } catch {
    return false
  }
}
