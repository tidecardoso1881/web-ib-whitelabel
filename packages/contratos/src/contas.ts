import { z } from 'zod'
import { contaSchema, identificadorSchema, textoSchema } from './comum.ts'
import { saldoSchema } from './lancamentos.ts'

export const listarContasSchema = z.strictObject({})
export const contaBancariaSchema = z.object({
  id: identificadorSchema,
  razaoSocial: textoSchema,
  cnpj: z.string().regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/),
  agencia: z.string().regex(/^\d{4}$/),
  conta: identificadorSchema,
  categoria: textoSchema,
  saldo: z.number(),
})
export const listaContasSchema = z.object({ itens: z.array(contaBancariaSchema) })

export type ContaBancaria = z.infer<typeof contaBancariaSchema>
type ContaEntrada = z.infer<typeof contaSchema>

export interface ContasServico {
  /** GET /contas */
  listar(entrada?: z.infer<typeof listarContasSchema>): Promise<z.infer<typeof listaContasSchema>>
  /** GET /contas/{conta} */
  obter(entrada: ContaEntrada): Promise<ContaBancaria>
  /** PUT /sessao/conta */
  trocar(entrada: ContaEntrada): Promise<ContaBancaria>
  /** GET /contas/{conta}/saldo */
  saldo(entrada: ContaEntrada): Promise<z.infer<typeof saldoSchema>>
}
