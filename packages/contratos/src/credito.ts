import { z } from 'zod'
import { contaSchema, identificadorSchema, textoSchema } from './comum.ts'

export const produtoCreditoSchema = z.enum([
  'capital-de-giro',
  'antecipacao',
  'hot-money',
  'limite-especial',
])
export const carenciaCreditoSchema = z.union([z.literal(0), z.literal(30), z.literal(60)])
const dinheiro = z.number().nonnegative()

export const ofertaCreditoSchema = z.object({
  produto: produtoCreditoSchema,
  nome: textoSchema,
  limite: dinheiro,
  disponivel: dinheiro,
  minimo: dinheiro,
  taxaMensal: z.number().nonnegative(),
  prazos: z.array(z.number().int().positive()).min(1),
  carencias: z.array(carenciaCreditoSchema).min(1),
})
export const resumoCreditoSchema = z.object({
  ofertas: z.array(ofertaCreditoSchema),
  limiteTotalDisponivel: dinheiro,
  emUso: dinheiro,
  contratosAtivos: z.number().int().nonnegative(),
})
export const parcelaCreditoSchema = z.object({
  numero: z.number().int().positive(),
  vencimento: z.iso.date(),
  valor: dinheiro,
  juros: dinheiro,
  amortizacao: dinheiro,
  saldo: dinheiro,
})
export const simularCreditoSchema = contaSchema.extend({
  produto: produtoCreditoSchema,
  valor: z.number().positive().max(1_000_000),
  prazo: z.number().int().positive().max(60),
  carencia: carenciaCreditoSchema,
})
export const simulacaoCreditoSchema = simularCreditoSchema.extend({
  id: identificadorSchema,
  nome: textoSchema,
  parcela: dinheiro,
  total: dinheiro,
  taxaMensal: z.number().nonnegative(),
  taxaAnual: z.number().nonnegative(),
  cetAnual: z.number().nonnegative(),
  iof: dinheiro,
  primeiroVencimento: z.iso.date(),
  parcelas: z.array(parcelaCreditoSchema).min(1),
})
export const recebivelCreditoSchema = z.object({
  id: identificadorSchema,
  descricao: textoSchema,
  valor: dinheiro,
  vencimento: z.iso.date(),
})
export const statusContratoCreditoSchema = z.enum([
  'aguardando-aprovacao',
  'aguardando-assinaturas',
  'ativo',
  'liquidado',
  'reprovado',
])
export const contratoCreditoSchema = z.object({
  id: identificadorSchema,
  status: statusContratoCreditoSchema,
  simulacao: simulacaoCreditoSchema,
  assinantes: z.array(
    z.object({
      id: identificadorSchema,
      nome: textoSchema,
      titular: z.boolean(),
      assinouEm: z.iso.datetime().optional(),
    }),
  ),
  criadoEm: z.iso.datetime(),
  liberadoEm: z.iso.datetime().optional(),
  parcelasPagas: z.number().int().nonnegative(),
  saldoDevedor: dinheiro,
  proximaParcela: parcelaCreditoSchema.optional(),
  lancamentoId: identificadorSchema.optional(),
  valorLiquido: dinheiro,
  recebiveis: z.array(identificadorSchema),
})
export const contratarCreditoSchema = contaSchema.extend({
  simulacaoId: identificadorSchema,
  recebiveis: z.array(identificadorSchema).max(20).optional(),
})
export const obterContratoCreditoSchema = contaSchema.extend({ contratoId: identificadorSchema })
export const obterSimulacaoCreditoSchema = contaSchema.extend({ simulacaoId: identificadorSchema })
export const assinarCreditoSchema = obterContratoCreditoSchema.extend({
  simular: z.boolean().optional(),
})
export const listarContratosCreditoSchema = contaSchema.extend({
  status: z.enum(['ativos', 'liquidados']).optional(),
})

export type ProdutoCredito = z.infer<typeof produtoCreditoSchema>
export type CarenciaCredito = z.infer<typeof carenciaCreditoSchema>
export type OfertaCredito = z.infer<typeof ofertaCreditoSchema>
export type ParcelaCredito = z.infer<typeof parcelaCreditoSchema>
export type SimulacaoCredito = z.infer<typeof simulacaoCreditoSchema>
export type RecebivelCredito = z.infer<typeof recebivelCreditoSchema>
export type ContratoCredito = z.infer<typeof contratoCreditoSchema>

export interface CreditoServico {
  /** GET /contas/{conta}/credito/ofertas */
  listarOfertas(entrada: z.infer<typeof contaSchema>): Promise<z.infer<typeof resumoCreditoSchema>>
  /** POST /contas/{conta}/credito/simulacoes */
  simular(entrada: z.infer<typeof simularCreditoSchema>): Promise<SimulacaoCredito>
  /** GET /contas/{conta}/credito/simulacoes/{simulacaoId} */
  obterSimulacao(entrada: z.infer<typeof obterSimulacaoCreditoSchema>): Promise<SimulacaoCredito>
  /** GET /contas/{conta}/credito/recebiveis */
  listarRecebiveis(entrada: z.infer<typeof contaSchema>): Promise<RecebivelCredito[]>
  /** POST /contas/{conta}/credito/contratos */
  contratar(entrada: z.infer<typeof contratarCreditoSchema>): Promise<ContratoCredito>
  /** POST /contas/{conta}/credito/contratos/{contratoId}/assinaturas */
  assinar(entrada: z.infer<typeof assinarCreditoSchema>): Promise<ContratoCredito>
  /** GET /contas/{conta}/credito/contratos?status= */
  listarContratos(entrada: z.infer<typeof listarContratosCreditoSchema>): Promise<ContratoCredito[]>
  /** GET /contas/{conta}/credito/contratos/{contratoId} */
  obterContrato(entrada: z.infer<typeof obterContratoCreditoSchema>): Promise<ContratoCredito>
}
