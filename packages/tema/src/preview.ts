import { z } from 'zod'
import { brandSchema, themeModes } from './schema'

export const PORTAL_PREVIEW_PATH = '/previa/portal'
export const PREVIEW_READY = 'ib:previa:pronta'
export const PREVIEW_BRAND = 'ib:previa:marca'

export const previewMessageSchema = z.object({
  type: z.literal(PREVIEW_BRAND),
  brand: brandSchema,
  theme: z.enum(themeModes),
  onlyBackground: z.boolean(),
})

export type PreviewMessage = z.infer<typeof previewMessageSchema>
