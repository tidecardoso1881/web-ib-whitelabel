import { z } from 'zod'

export const marcaIdSchema = z.string().regex(/^[a-z0-9-]{10,32}$/)

/**
 * POST /api/cms/marcas com { marca } → 201 MarcaSalva
 * GET /api/cms/marcas/:id → 200 MarcaSalva ou 404
 * PUT /api/cms/marcas/:id com { marca } → 200 MarcaSalva
 */
export const marcaSalvaSchema = z.object({
  id: marcaIdSchema,
  criadaEm: z.iso.datetime(),
  atualizadaEm: z.iso.datetime(),
  marca: z.unknown(),
})

export type MarcaSalva = z.infer<typeof marcaSalvaSchema>
