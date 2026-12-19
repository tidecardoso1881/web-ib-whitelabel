import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'

export const boletoCoreSchema = z.object({
  id: identificadorSchema,
  conta: identificadorSchema,
  nossoNumero: identificadorSchema,
  pagador: textoSchema,
  valorCentavos: z.int().positive(),
  vencimento: z.iso.date(),
  status: z.enum(['aberto', 'compensado', 'cancelado']),
})
export type BoletoCore = z.infer<typeof boletoCoreSchema>
