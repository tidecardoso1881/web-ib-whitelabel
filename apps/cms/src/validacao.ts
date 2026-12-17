import { z } from 'zod'
import { brandSchema } from '@ib/tema/schema'

export class ErroEntrada extends Error {
  readonly status: 400 | 404 | 413 | 415
  constructor(status: ErroEntrada['status'], mensagem: string) {
    super(mensagem)
    this.status = status
  }
}

// Aceita SVG estático. Recusa o documento inteiro se precisar interpretar entidades,
// CSS escapado, elementos ativos ou recursos que não sejam fragmentos locais.
const elementos = new Set(
  'svg g defs title desc path rect circle ellipse line polyline polygon linearGradient radialGradient stop clipPath mask pattern use symbol text tspan filter feGaussianBlur feOffset feBlend feColorMatrix feComposite feFlood feMerge feMergeNode'.split(
    ' ',
  ),
)
function svgSeguro(bytes: Buffer) {
  const texto = bytes
    .toString('utf8')
    .trim()
    .replace(/^<\?xml\s+version=["']1\.0["'](?:\s+encoding=["']utf-8["'])?\s*\?>\s*/i, '')
    .replaceAll(/<!--[\s\S]*?-->/g, '')
    .trim()
  if (
    !/^<svg[\s/>]/.test(texto) ||
    /[&\\@\0�]|<[?!]|\/\*|javascript\s*:|(?:^|\s)(?:on\S*|xml:base)\s*=/i.test(texto)
  )
    return false
  for (const [, tag] of texto.matchAll(/<\/?([^\s/>]+)/g)) {
    if (!elementos.has(tag)) return false
  }
  const restante = texto
    .replaceAll(/\s(?:xlink:)?href\s*=\s*["']#[\w.-]+["']/gi, '')
    .replaceAll(/url\(\s*["']?#[\w.-]+["']?\s*\)/gi, '')
  return !/href\s*=|url\s*\(|\b(?:src|style)\s*=\s*["'][^"']*(?:https?:|\/\/|data:)/i.test(restante)
}

function validarImagem(valor: unknown) {
  if (typeof valor !== 'string' || !valor.startsWith('data:')) return
  const cabecalho = /^data:image\/(png|jpeg|webp|svg\+xml);base64,/.exec(valor)
  if (!cabecalho) throw new ErroEntrada(415, 'Tipo de imagem não permitido.')
  const base64 = valor.slice(cabecalho[0].length)
  const bytes = Buffer.from(base64, 'base64')
  if (bytes.length > 2 * 1024 * 1024) throw new ErroEntrada(413, 'A imagem excede 2 MB.')
  if (!bytes.length || bytes.toString('base64') !== base64)
    throw new ErroEntrada(400, 'Imagem inválida.')
  const tipo = cabecalho[1]
  if (tipo === 'svg+xml') {
    if (!svgSeguro(bytes)) throw new ErroEntrada(400, 'SVG inválido ou inseguro.')
    return
  }
  const assinatura = bytes.subarray(0, 12).toString('hex')
  if (
    (tipo === 'png' && assinatura.startsWith('89504e470d0a1a0a')) ||
    (tipo === 'jpeg' && assinatura.startsWith('ffd8ff')) ||
    (tipo === 'webp' && /^52494646.{8}57454250/.test(assinatura))
  )
    return
  throw new ErroEntrada(415, 'O conteúdo não corresponde ao tipo da imagem.')
}

const imagem = z.unknown().optional()
const entrada = z.object({
  marca: z.object({
    logo: z.object({ default: imagem, negative: imagem, symbol: imagem }).optional(),
    login: z.object({ image: imagem }).optional(),
    background: z.object({ image: imagem }).optional(),
  }),
})

export function validarMarca(dados: unknown) {
  const campos = entrada.safeParse(dados)
  if (!campos.success) throw new ErroEntrada(400, 'Marca inválida.')
  const { logo, login, background } = campos.data.marca
  for (const valor of [
    logo?.default,
    logo?.negative,
    logo?.symbol,
    login?.image,
    background?.image,
  ])
    validarImagem(valor)
  const resultado = z.object({ marca: brandSchema }).safeParse(dados)
  if (!resultado.success) throw new ErroEntrada(400, 'Marca inválida.')
  return resultado.data.marca
}
