import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'
import { centavosSchema, chaveIdempotenciaSchema } from './core-comum.ts'
import { lancamentoSchema } from './lancamentos.ts'

// Saldo e valor assinado do lançamento são expressos em centavos no core (R-01).
export const contaCoreSchema = z.object({
  id: identificadorSchema,
  agencia: identificadorSchema,
  numero: identificadorSchema,
  titular: textoSchema,
  saldo: centavosSchema.nonnegative(),
})
// `operacao`, `saldoApos` e `dataContabil` são opcionais na v1: o core simulado ainda não os envia.
export const lancamentoCoreSchema = lancamentoSchema.extend({
  conta: identificadorSchema,
  valor: centavosSchema,
  descricao: textoSchema,
  status: z.literal('efetivado'),
  operacao: identificadorSchema.optional(),
  saldoApos: centavosSchema.optional(),
  dataContabil: z.iso.date().optional(),
})
export const tiposOperacaoCore = [
  'transferencia',
  'ajuste',
  'compensacao_boleto',
  'estorno',
  'abertura',
  'migracao',
] as const
// Operação: conjunto de lançamentos que somam zero (partidas dobradas, R-08).
export const operacaoCoreSchema = z.object({
  id: identificadorSchema,
  tipo: z.enum(tiposOperacaoCore),
  estornoDe: identificadorSchema.nullable(),
  dataContabil: z.iso.date(),
  efetivadaEm: z.iso.datetime({ offset: true }),
  lancamentos: lancamentoCoreSchema.array().min(2),
})
// A chave pode vir no corpo (como hoje) ou no cabeçalho Idempotency-Key; se vierem as duas,
// o core confere se são iguais (SDD-00, 4.2).
export const transferenciaCoreSchema = z
  .strictObject({
    origem: identificadorSchema,
    destino: identificadorSchema,
    valorCentavos: z.int().positive(),
    descricao: textoSchema,
    idempotencia: chaveIdempotenciaSchema.optional(),
  })
  .refine(({ origem, destino }) => origem !== destino)
  .describe('A conta de destino precisa ser diferente da conta de origem.')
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
  .describe('Quando as duas datas vêm, `de` não pode ser depois de `ate`.')
export const comprovanteCoreSchema = z.object({
  id: identificadorSchema,
  transferencia: transferenciaCoreSchema,
  operacao: operacaoCoreSchema.optional(),
})
export type ContaCore = z.infer<typeof contaCoreSchema>
export type LancamentoCore = z.infer<typeof lancamentoCoreSchema>
export type OperacaoCore = z.infer<typeof operacaoCoreSchema>
export type TipoOperacaoCore = OperacaoCore['tipo']
export type TransferenciaCore = z.infer<typeof transferenciaCoreSchema>
export type AjusteCore = z.infer<typeof ajusteCoreSchema>
export type PeriodoCore = z.infer<typeof periodoCoreSchema>
export type ComprovanteCore = z.infer<typeof comprovanteCoreSchema>
