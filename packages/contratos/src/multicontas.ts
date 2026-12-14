import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'
import { usuarioSchema } from './usuario.ts'

/** Visão consolidada de todas as contas do usuário (E12 · H12.10). Valores fictícios. */
export const contaConsolidadaSchema = z.object({
  id: identificadorSchema,
  razaoSocial: textoSchema,
  /** CNPJ com o miolo escondido (só os 2 primeiros e os 2 últimos dígitos aparecem). */
  cnpjMascarado: z.string().regex(/^\d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$/),
  agencia: z.string().regex(/^\d{4}$/),
  conta: identificadorSchema,
  saldo: z.number(),
  entradasDia: z.number().nonnegative(),
  saidasDia: z.number().nonnegative(),
  /** Valor das operações agendadas (lançamentos futuros). */
  agendado: z.number().nonnegative(),
  /** Quantas operações estão agendadas. */
  agendadas: z.number().int().nonnegative(),
})

export const diaPrevistoSchema = z.object({
  /** aaaa-mm-dd */
  data: z.iso.date(),
  entradas: z.number().nonnegative(),
  saidas: z.number().nonnegative(),
})

export const consolidadoSchema = z.object({
  saldoTotal: z.number(),
  quantidadeContas: z.number().int().nonnegative(),
  totalAgendado: z.number().nonnegative(),
  quantidadeAgendada: z.number().int().nonnegative(),
  contas: z.array(contaConsolidadaSchema),
  /** Os próximos 7 dias (hoje não entra), somando todas as contas. */
  proximosDias: z.array(diaPrevistoSchema).length(7),
})

export type ContaConsolidada = z.infer<typeof contaConsolidadaSchema>
export type DiaPrevisto = z.infer<typeof diaPrevistoSchema>
export type Consolidado = z.infer<typeof consolidadoSchema>

export interface MulticontasServico {
  /** GET /usuarios/{usuario}/multicontas */
  consolidado(entrada: z.infer<typeof usuarioSchema>): Promise<Consolidado>
}
