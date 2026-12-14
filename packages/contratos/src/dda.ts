import { z } from 'zod'
import { contaSchema, identificadorSchema, textoSchema } from './comum.ts'

export const situacaoBoletoDdaSchema = z.enum([
  'a-vencer',
  'vence-hoje',
  'vencido',
  'pago',
  'em-aprovacao',
])

export const boletoDdaSchema = z.object({
  id: identificadorSchema,
  beneficiario: textoSchema,
  vencimento: z.iso.date(),
  valor: z.number().positive().multipleOf(0.01),
  situacao: situacaoBoletoDdaSchema,
  lancamentoId: identificadorSchema.optional(),
})

export const pagarDdaSchema = contaSchema.extend({
  ids: z.array(identificadorSchema).min(1).max(100),
})
export type BoletoDda = z.infer<typeof boletoDdaSchema>

export interface DdaServico {
  /** GET /contas/{conta}/cobranca/dda */
  listar(entrada: z.infer<typeof contaSchema>): Promise<BoletoDda[]>
  /** POST /contas/{conta}/cobranca/dda/pagamentos */
  pagar(entrada: z.infer<typeof pagarDdaSchema>): Promise<BoletoDda[]>
}
