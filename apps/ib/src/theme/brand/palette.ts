import {
  clampChroma,
  converter,
  differenceEuclidean,
  formatHex,
  interpolate,
  wcagContrast,
  type Oklch,
} from 'culori'

/**
 * Sugestão de cores pela teoria das cores, toda no navegador (sem serviço externo):
 * tira as cores dominantes do logo (ou da imagem) e monta combinações de principal e
 * secundária, já ajustadas para passar no teste de contraste.
 */

const toOklch = converter('oklch')
const WHITE = '#FFFFFF'

export interface PaletteSuggestion {
  id: 'monocromatica' | 'analoga' | 'complementar' | 'triade'
  name: string
  primary: string
  secondary: string
}

function hex(l: number, c: number, h: number): string {
  return formatHex(clampChroma({ mode: 'oklch', l, c, h } as Oklch, 'oklch')).toUpperCase()
}

/** Cor com croma suficiente para contar como "cor" (não preto, branco ou cinza). */
export function isChromatic(color: string): boolean {
  const o = toOklch(color)
  return !!o && (o.c ?? 0) >= 0.04 && o.l > 0.12 && o.l < 0.97
}

/**
 * Cores dominantes de pixels RGBA: agrupa por matiz em 24 faixas, ignora transparente,
 * preto, branco e cinza, e devolve a média de cada faixa, da mais usada para a menos.
 */
export function dominantColors(data: Uint8ClampedArray, max = 4): string[] {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
    const o = toOklch({ mode: 'rgb', r: r / 255, g: g / 255, b: b / 255 })
    if (!o || (o.c ?? 0) < 0.04 || o.l < 0.12 || o.l > 0.97) continue
    const key = Math.floor(((o.h ?? 0) % 360) / 15)
    const acc = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    acc.n += 1
    acc.r += r
    acc.g += g
    acc.b += b
    buckets.set(key, acc)
  }
  return [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, max)
    .map((a) =>
      formatHex({
        mode: 'rgb',
        r: a.r / a.n / 255,
        g: a.g / a.n / 255,
        b: a.b / a.n / 255,
      }).toUpperCase(),
    )
}

/** Lê a imagem num canvas pequeno e devolve as cores dominantes. */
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

/** Ajusta a luminosidade até a cor ter o contraste pedido sobre o fundo. */
function withContrast(color: string, background: string, min: number): string {
  const o = toOklch(color)
  if (!o) return color
  const dir = wcagContrast(WHITE, background) > wcagContrast('#000000', background) ? 1 : -1
  let { l } = o
  let out = hex(l, o.c ?? 0, o.h ?? 0)
  for (let i = 0; i < 40 && wcagContrast(out, background) < min; i += 1) {
    l = Math.min(0.98, Math.max(0.05, l + dir * 0.02))
    out = hex(l, o.c ?? 0, o.h ?? 0)
  }
  return out
}

/**
 * Quatro combinações a partir da cor base. A principal precisa de contraste 3:1 sobre o
 * fundo escuro (botões e destaques); a secundária, de 4,5:1 sobre o branco, porque vira
 * a cor dos textos no tema claro.
 */
export function suggestPalettes(base: string, darkBackground: string): PaletteSuggestion[] {
  const o = toOklch(base)
  if (!o) return []
  const l = o.l
  const c = Math.max(o.c ?? 0, 0.08)
  const h = o.h ?? 0
  const make = (
    id: PaletteSuggestion['id'],
    name: string,
    second: [number, number, number],
  ): PaletteSuggestion => ({
    id,
    name,
    primary: withContrast(hex(l, c, h), darkBackground, 3),
    secondary: withContrast(hex(...second), WHITE, 4.5),
  })
  return [
    make('monocromatica', 'Monocromática', [Math.max(0.3, l - 0.25), c * 0.8, h]),
    make('analoga', 'Análoga', [l, c, (h + 30) % 360]),
    make('complementar', 'Complementar', [l, c, (h + 180) % 360]),
    make('triade', 'Tríade', [l, c, (h + 120) % 360]),
  ]
}

/**
 * Cores do fundo (tema escuro) a partir de uma combinação: tons escuros da principal e da
 * secundária, para o texto claro continuar legível. Ordem: início, fim e os dois pontos
 * extras da malha.
 */
export function backgroundFor(s: Pick<PaletteSuggestion, 'primary' | 'secondary'>): string[] {
  const p = toOklch(s.primary)
  const q = toOklch(s.secondary)
  const tone = (o: Oklch | undefined, l: number) => hex(l, Math.min(o?.c ?? 0, 0.09), o?.h ?? 0)
  return [tone(p, 0.22), tone(q, 0.3), tone(p, 0.32), tone(q, 0.2)]
}

/**
 * Cores sugeridas para o fundo, tiradas da própria paleta da marca: tons escuros da
 * principal e da secundária em três profundidades, uma mistura das duas e um neutro com o
 * matiz da principal. Escuras o bastante para o texto claro, e longe das duas cores da
 * marca para cartões e gráficos não se misturarem ao fundo.
 */
export function solidSuggestions(primary: string, secondary: string): string[] {
  const p = toOklch(primary)
  const q = toOklch(secondary)
  const hp = p?.h ?? 0
  const hq = q?.h ?? hp
  const cp = Math.min(p?.c ?? 0, 0.09)
  const cq = Math.min(q?.c ?? 0, 0.09)
  const blend = toOklch(interpolate([primary, secondary], 'oklab')(0.5))
  const list = [
    hex(0.2, cp, hp),
    hex(0.27, cp, hp),
    hex(0.34, cp, hp),
    hex(0.22, cq, hq),
    hex(0.3, cq, hq),
    hex(0.26, Math.min(blend?.c ?? 0, 0.07), blend?.h ?? hp),
    hex(0.17, Math.min(cp, 0.015), hp),
  ]
  return [...new Set(list)].filter((c) => !tooSimilar(c, primary) && !tooSimilar(c, secondary))
}

const distance = differenceEuclidean('oklab')

/** Duas cores quase iguais aos olhos (diferença perceptual baixa em Oklab). */
export function tooSimilar(a: string, b: string): boolean {
  return distance(a, b) < 0.12
}

/**
 * Cores claras para o texto no tema escuro, começando pelo branco: off-white e tons bem
 * claros da principal e da secundária. Só entram as que têm contraste 4,5:1 em todo o fundo.
 */
export function textSuggestions(
  primary: string,
  secondary: string,
  backgrounds: readonly string[],
): string[] {
  const p = toOklch(primary)
  const q = toOklch(secondary)
  const list = [
    WHITE,
    hex(0.97, 0.012, p?.h ?? 0),
    hex(0.96, 0.02, 85),
    hex(0.92, 0.05, p?.h ?? 0),
    hex(0.92, 0.05, q?.h ?? p?.h ?? 0),
    hex(0.88, 0.08, q?.h ?? p?.h ?? 0),
  ]
  const readable = (c: string) => backgrounds.every((bg) => wcagContrast(c, bg) >= 4.5)
  return [...new Set(list)].filter(readable)
}

/** Paleta para as cores do degradê: os fundos sugeridos e os tons escuros da combinação. */
export function gradientSuggestions(primary: string, secondary: string): string[] {
  const all = [...solidSuggestions(primary, secondary), ...backgroundFor({ primary, secondary })]
  return [...new Set(all)].filter((c) => !tooSimilar(c, primary) && !tooSimilar(c, secondary))
}

/** O texto é o branco padrão (não precisa ser salvo). */
export const isWhite = (c: string) => c.toUpperCase() === WHITE
