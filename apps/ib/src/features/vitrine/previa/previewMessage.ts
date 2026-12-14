import { z } from 'zod'
import { brandSchema, themeModes } from '@/theme/brand/schema'

export const PREVIEW_READY = 'ib:previa:pronta'
export const PREVIEW_BRAND = 'ib:previa:marca'

const previewMessageSchema = z.object({
  type: z.literal(PREVIEW_BRAND),
  brand: brandSchema,
  theme: z.enum(themeModes),
  onlyBackground: z.boolean(),
})

export type PreviewMessage = z.infer<typeof previewMessageSchema>

export function readPreviewMessage(
  event: Pick<MessageEvent<unknown>, 'origin' | 'source' | 'data'>,
  origin: string,
  parent: Window,
): PreviewMessage | null {
  if (event.origin !== origin || event.source !== parent) return null
  const result = previewMessageSchema.safeParse(event.data)
  return result.success ? result.data : null
}
