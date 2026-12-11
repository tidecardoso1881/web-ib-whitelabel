import { parseBrand, type BrandConfig } from './schema'

/** Parte do endereço usada no link compartilhável: https://site/#marca=<código> */
export const SHARE_KEY = 'marca'
const MAX_SHARE_CHARS = 8_000

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

/**
 * Remove o que não cabe num link: imagens enviadas pelo visitante (data URLs).
 * Imagens do próprio site (caminhos "/...") continuam.
 */
export function shareableBrand(brand: BrandConfig): BrandConfig {
  const keep = (v?: string) => (v && !v.startsWith('data:') ? v : undefined)
  return {
    ...brand,
    logo: {
      default: keep(brand.logo.default),
      negative: keep(brand.logo.negative),
      symbol: keep(brand.logo.symbol),
    },
    background: { ...brand.background, image: keep(brand.background.image) },
    login: { ...brand.login, image: keep(brand.login.image) },
  }
}

/** Gera o código da marca para o link (compactado). */
export async function encodeBrand(brand: BrandConfig): Promise<string> {
  const json = JSON.stringify(shareableBrand(brand))
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw'))
  return toBase64Url(packed)
}

/** Lê o código do link. Qualquer coisa inválida vira null (nunca quebra a página). */
export async function decodeBrand(code: string): Promise<BrandConfig | null> {
  if (!code || code.length > MAX_SHARE_CHARS || !/^[\w-]+$/.test(code)) return null
  try {
    const raw = await pipe(fromBase64Url(code), new DecompressionStream('deflate-raw'))
    if (raw.length > 64_000) return null
    return parseBrand(JSON.parse(new TextDecoder().decode(raw)))
  } catch {
    return null
  }
}

/** Extrai o código de um hash como "#marca=abc". */
export function readShareCode(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  return params.get(SHARE_KEY)
}
