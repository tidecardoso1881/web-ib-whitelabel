import { previewMessageSchema, type PreviewMessage } from '@ib/tema/preview'

export function readPreviewMessage(
  event: Pick<MessageEvent<unknown>, 'origin' | 'source' | 'data'>,
  origin: string,
  parent: Window,
): PreviewMessage | null {
  if (event.origin !== origin || event.source !== parent) return null
  const result = previewMessageSchema.safeParse(event.data)
  return result.success ? result.data : null
}
