import { z } from 'zod'
import { isPortalPreview } from '@/lib/portalPreview'

/** Os cards da Home, na ordem do Figma. */
export const WIDGET_IDS = [
  'extrato',
  'pagar',
  'banner-cartao',
  'cobranca',
  'multicontas',
  'limites',
  'transferir',
  'pix',
  'aprovacoes',
] as const
export type WidgetId = (typeof WIDGET_IDS)[number]

export type Span = 1 | 2 | 3
export interface WidgetPlacement {
  id: WidgetId
  /** Colunas (1 a 3). */
  w: Span
  /** Linhas da grade (1 a 3): pequeno, médio, grande. */
  h: Span
}
export interface HomeLayout {
  version: 1
  items: WidgetPlacement[]
}

/** Arrumação original, como a tela "Home" do Figma: 3 colunas, todos pequenos. */
export const DEFAULT_LAYOUT: HomeLayout = {
  version: 1,
  items: WIDGET_IDS.map((id) => ({ id, w: 1, h: 1 })),
}

const span = z.union([z.literal(1), z.literal(2), z.literal(3)])
const schema = z.object({
  version: z.literal(1),
  items: z
    .array(z.object({ id: z.enum(WIDGET_IDS), w: span, h: span }))
    .refine((items) => new Set(items.map((i) => i.id)).size === items.length),
})

/** Uma Home por marca e por usuário: um não vê a arrumação do outro. */
export const layoutKey = (brandKey: string, userId: string) =>
  `ib:home-layout:${brandKey}:${userId}`

/** Chave curta da marca a partir do que a identifica (id, nome e cor principal). */
export function brandKeyOf(brand: { id: string; name: string; colors: { primary: string } }) {
  const text = `${brand.id}|${brand.name}|${brand.colors.primary}`
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

export function loadLayout(key: string): HomeLayout {
  if (isPortalPreview) return DEFAULT_LAYOUT
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return DEFAULT_LAYOUT
    const parsed = schema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : DEFAULT_LAYOUT
  } catch {
    return DEFAULT_LAYOUT
  }
}

export function saveLayout(key: string, layout: HomeLayout) {
  try {
    localStorage.setItem(key, JSON.stringify(layout))
    return true
  } catch {
    return false
  }
}

/** Em telas com menos colunas, o card ocupa no máximo as que existem, sem mudar o salvo. */
export const shownWidth = (w: Span, columns: number) => Math.min(w, columns)

export function move<T>(list: T[], from: number, to: number): T[] {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}
