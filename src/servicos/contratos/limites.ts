import { z } from 'zod'
import { contaSchema, textoSchema } from './comum'

const tiposLimite = ['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras'] as const
const tipoLimiteSchema = z.enum(tiposLimite)
const tipoOperacaoSchema = z.enum([...tiposLimite, 'Boleto', 'Convênio', 'Cartão'])
const pessoaSchema = z.enum(['pj', 'pf'])
const valorMonetarioSchema = z.number().max(Number.MAX_SAFE_INTEGER / 100)

export const limitePessoaSchema = z.object({
  total: z.number().nonnegative(),
  disponivel: z.number().nonnegative(),
  cadastrados: z.number().nonnegative(),
  naoCadastrados: z.number().nonnegative(),
})

export const limitesSchema = z.object({
  periodo: textoSchema,
  tipos: z.record(tipoLimiteSchema, z.object({ pj: limitePessoaSchema, pf: limitePessoaSchema })),
  horarios: z.array(z.object({ rotulo: textoSchema, faixa: textoSchema })),
})

export const listarLimitesSchema = contaSchema
const operacaoLimiteSchema = contaSchema.extend({
  tipo: tipoOperacaoSchema,
  pessoa: pessoaSchema.optional(),
})

export const ajustarLimiteSchema = operacaoLimiteSchema.extend({
  total: valorMonetarioSchema.nonnegative(),
})

export const verificarLimiteSchema = operacaoLimiteSchema.extend({
  valor: valorMonetarioSchema.min(-Number.MAX_SAFE_INTEGER / 100),
})

export const verificacaoLimiteSchema = z.object({ permitido: z.boolean() })

export type Limites = z.infer<typeof limitesSchema>
export type LimitePessoa = z.infer<typeof limitePessoaSchema>

export interface LimitesServico {
  /** GET /contas/{conta}/limites */
  listar(entrada: z.infer<typeof listarLimitesSchema>): Promise<Limites>
  /** PATCH /contas/{conta}/limites/{tipo}?pessoa= */
  ajustar(entrada: z.infer<typeof ajustarLimiteSchema>): Promise<LimitePessoa>
  /** GET /contas/{conta}/limites/{tipo}/verificacao?pessoa=&valor= */
  verificar(
    entrada: z.infer<typeof verificarLimiteSchema>,
  ): Promise<z.infer<typeof verificacaoLimiteSchema>>
}
