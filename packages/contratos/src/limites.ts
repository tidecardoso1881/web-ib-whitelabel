import { z } from 'zod'
import { contaSchema, textoSchema } from './comum.ts'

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

export const INICIOS_NOTURNO = [19, 20, 21, 22] as const
const inicioNoturnoSchema = z.union(
  INICIOS_NOTURNO.map((h) => z.literal(h)) as [
    z.ZodLiteral<19>,
    z.ZodLiteral<20>,
    z.ZodLiteral<21>,
    z.ZodLiteral<22>,
  ],
)

export const pedidoLimiteSchema = z.object({
  tipo: tipoLimiteSchema,
  pessoa: pessoaSchema,
  valor: valorMonetarioSchema.nonnegative(),
  criadoEm: z.iso.datetime(),
  status: z.enum(['em-analise']),
})

/** Horário do noturno, o máximo do pacote por tipo e os pedidos de aumento em análise. */
export const configuracaoLimitesSchema = z.object({
  inicioNoturno: inicioNoturnoSchema,
  maximos: z.record(
    tipoLimiteSchema,
    z.object({ pj: z.number().nonnegative(), pf: z.number().nonnegative() }),
  ),
  pedidos: z.array(pedidoLimiteSchema),
})

export const definirInicioNoturnoSchema = listarLimitesSchema.extend({
  inicio: inicioNoturnoSchema,
})

export const solicitarAumentoSchema = operacaoLimiteSchema.extend({
  tipo: tipoLimiteSchema,
  pessoa: pessoaSchema,
  valor: valorMonetarioSchema.nonnegative(),
})

export const resultadoAumentoSchema = z.object({
  /** "aplicado": coube no máximo do pacote e o limite já mudou. "em-analise": passou do máximo. */
  resultado: z.enum(['aplicado', 'em-analise']),
  limite: limitePessoaSchema,
  pedido: pedidoLimiteSchema.optional(),
})

export type ConfiguracaoLimites = z.infer<typeof configuracaoLimitesSchema>
export type PedidoLimite = z.infer<typeof pedidoLimiteSchema>
export type ResultadoAumento = z.infer<typeof resultadoAumentoSchema>
export type TipoLimiteId = z.infer<typeof tipoLimiteSchema>
export type PessoaLimiteId = z.infer<typeof pessoaSchema>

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
  /** GET /contas/{conta}/limites/configuracao */
  configuracao(entrada: z.infer<typeof listarLimitesSchema>): Promise<ConfiguracaoLimites>
  /** PUT /contas/{conta}/limites/horarios/noturno */
  definirInicioNoturno(
    entrada: z.infer<typeof definirInicioNoturnoSchema>,
  ): Promise<ConfiguracaoLimites>
  /** POST /contas/{conta}/limites/{tipo}/pedidos?pessoa= (acima do máximo do pacote, fica em análise) */
  solicitarAumento(entrada: z.infer<typeof solicitarAumentoSchema>): Promise<ResultadoAumento>
}
