import { z } from 'zod'
import { contaSchema, identificadorSchema, textoSchema } from './comum.ts'

/** Pacote de serviços da conta e tarifas avulsas (E12 · H12.8). Valores e nomes são fictícios. */
export const pacoteSchema = z.object({
  nome: textoSchema,
  mensalidade: z.number().nonnegative(),
  inclui: z.array(textoSchema),
})

export const tarifaAvulsaSchema = z.object({
  id: identificadorSchema,
  servico: textoSchema,
  /** Valor de cada uso depois da cota gratuita. */
  valor: z.number().nonnegative(),
  /** Quantas vezes por mês o serviço não é cobrado (0 = sempre cobrado). */
  gratuitas: z.number().int().nonnegative(),
})

export const tarifasContaSchema = z.object({
  pacote: pacoteSchema,
  avulsas: z.array(tarifaAvulsaSchema),
})

export type Pacote = z.infer<typeof pacoteSchema>
export type TarifaAvulsa = z.infer<typeof tarifaAvulsaSchema>
export type TarifasConta = z.infer<typeof tarifasContaSchema>

export interface TarifasServico {
  /** GET /contas/{conta}/tarifas (as tarifas já cobradas no mês estão no razão, canal Tarifa) */
  obter(entrada: z.infer<typeof contaSchema>): Promise<TarifasConta>
}
