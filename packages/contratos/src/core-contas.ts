import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'
import { lancamentoSchema } from './lancamentos.ts'

// Saldo e valor assinado do lançamento são expressos em centavos no core.
export const contaCoreSchema = z.object({
  id: identificadorSchema,
  agencia: identificadorSchema,
  numero: identificadorSchema,
  titular: textoSchema,
  saldo: z.int().nonnegative(),
})
export const lancamentoCoreSchema = lancamentoSchema.extend({
  conta: identificadorSchema,
  valor: z.int(),
  descricao: textoSchema,
  status: z.literal('efetivado'),
})
export const transferenciaCoreSchema = z
  .strictObject({
    origem: identificadorSchema,
    destino: identificadorSchema,
    valorCentavos: z.int().positive(),
    descricao: textoSchema,
    idempotencia: identificadorSchema,
  })
  .refine(({ origem, destino }) => origem !== destino)
export const ajusteCoreSchema = z.strictObject({
  conta: identificadorSchema,
  tipo: z.enum(['credito', 'debito']),
  valorCentavos: z.int().positive(),
  motivo: textoSchema,
})
export const periodoCoreSchema = z
  .strictObject({
    de: z.iso.date().optional(),
    ate: z.iso.date().optional(),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate)
export const comprovanteCoreSchema = z.object({
  id: identificadorSchema,
  transferencia: transferenciaCoreSchema,
})
export type ContaCore = z.infer<typeof contaCoreSchema>
export type LancamentoCore = z.infer<typeof lancamentoCoreSchema>
export type TransferenciaCore = z.infer<typeof transferenciaCoreSchema>
export type AjusteCore = z.infer<typeof ajusteCoreSchema>
export type PeriodoCore = z.infer<typeof periodoCoreSchema>
export type ComprovanteCore = z.infer<typeof comprovanteCoreSchema>
