import { z } from 'zod'
import { contaSchema, identificadorSchema, textoSchema } from './comum.ts'

/** Cartões empresariais fictícios (E10). Número sempre mascarado: só o final aparece. */
export const situacaoCartaoSchema = z.enum(['ativo', 'bloqueado', 'a-caminho', 'cancelado'])
export const tipoCartaoSchema = z.enum(['fisico', 'virtual'])
export const etapaCartaoSchema = z.enum(['pedido', 'producao', 'enviado', 'entregue'])
export const motivoCancelamentoSchema = z.enum(['perda', 'roubo', 'outro'])
export const categoriaCompraSchema = z.enum([
  'Alimentação',
  'Transporte',
  'Viagens',
  'Tecnologia',
  'Escritório',
  'Serviços',
])

export const SITUACAO_LABEL: Record<z.infer<typeof situacaoCartaoSchema>, string> = {
  ativo: 'Ativo',
  bloqueado: 'Bloqueado',
  'a-caminho': 'A caminho',
  cancelado: 'Cancelado',
}

export const TIPO_LABEL: Record<z.infer<typeof tipoCartaoSchema>, string> = {
  fisico: 'Físico',
  virtual: 'Virtual',
}

export const ETAPAS: { id: z.infer<typeof etapaCartaoSchema>; label: string }[] = [
  { id: 'pedido', label: 'Pedido' },
  { id: 'producao', label: 'Produção' },
  { id: 'enviado', label: 'Enviado' },
  { id: 'entregue', label: 'Entregue' },
]

export const MOTIVO_LABEL: Record<z.infer<typeof motivoCancelamentoSchema>, string> = {
  perda: 'Perda',
  roubo: 'Roubo',
  outro: 'Outro',
}

export const cartaoSchema = z.object({
  id: identificadorSchema,
  portador: textoSchema,
  /** Últimos 4 dígitos (o número inteiro nunca sai do serviço). */
  final: z.string().regex(/^\d{4}$/),
  tipo: tipoCartaoSchema,
  situacao: situacaoCartaoSchema,
  /** Só para "A caminho": em que etapa a entrega está. */
  etapa: etapaCartaoSchema.optional(),
  limite: z.number().nonnegative(),
  /** Soma das compras do mês atual. */
  gastoMes: z.number().nonnegative(),
  motivoCancelamento: motivoCancelamentoSchema.optional(),
})

export const compraSchema = z.object({
  id: identificadorSchema,
  cartaoId: identificadorSchema,
  /** aaaa-mm-dd */
  data: z.iso.date(),
  estabelecimento: textoSchema,
  categoria: categoriaCompraSchema,
  valor: z.number().positive(),
  parcela: z.object({ atual: z.number().int().positive(), total: z.number().int().positive() }),
})

export const resumoCartoesSchema = z.object({
  limiteTotal: z.number().nonnegative(),
  usado: z.number().nonnegative(),
  disponivel: z.number().nonnegative(),
  fatura: z.object({ valor: z.number().nonnegative(), vencimento: z.iso.date() }),
})

export const listaCartoesSchema = z.object({
  resumo: resumoCartoesSchema,
  cartoes: z.array(cartaoSchema),
})

export const listarCartoesSchema = contaSchema.extend({
  /** Busca pelo portador (sem acento e sem maiúsculas). */
  busca: z.string().trim().max(80).optional(),
  situacao: situacaoCartaoSchema.optional(),
})

export const cartaoPorIdSchema = contaSchema.extend({ id: identificadorSchema })

export const listarComprasSchema = cartaoPorIdSchema.extend({
  periodo: z.enum(['atual', 'anterior']).default('atual'),
  categoria: categoriaCompraSchema.optional(),
})

export const bloquearCartaoSchema = cartaoPorIdSchema.extend({ bloquear: z.boolean() })
export const cancelarCartaoSchema = cartaoPorIdSchema.extend({ motivo: motivoCancelamentoSchema })
export const ajustarLimiteCartaoSchema = cartaoPorIdSchema.extend({
  limite: z.number().nonnegative().max(100_000_000),
})

export type Cartao = z.infer<typeof cartaoSchema>
export type SituacaoCartao = z.infer<typeof situacaoCartaoSchema>
export type EtapaCartao = z.infer<typeof etapaCartaoSchema>
export type MotivoCancelamento = z.infer<typeof motivoCancelamentoSchema>
export type CategoriaCompra = z.infer<typeof categoriaCompraSchema>
export type Compra = z.infer<typeof compraSchema>
export type ResumoCartoes = z.infer<typeof resumoCartoesSchema>

export interface CartoesServico {
  /** GET /contas/{conta}/cartoes?busca=&situacao= */
  listar(entrada: z.infer<typeof listarCartoesSchema>): Promise<z.infer<typeof listaCartoesSchema>>
  /** GET /contas/{conta}/cartoes/{id} */
  obter(entrada: z.infer<typeof cartaoPorIdSchema>): Promise<Cartao>
  /** GET /contas/{conta}/cartoes/{id}/compras?periodo=&categoria= (mais recentes primeiro) */
  compras(entrada: z.input<typeof listarComprasSchema>): Promise<Compra[]>
  /** POST /contas/{conta}/cartoes/{id}/bloqueio */
  bloquear(entrada: z.infer<typeof bloquearCartaoSchema>): Promise<Cartao>
  /** POST /contas/{conta}/cartoes/{id}/cancelamento */
  cancelar(entrada: z.infer<typeof cancelarCartaoSchema>): Promise<Cartao>
  /** POST /contas/{conta}/cartoes/{id}/segunda-via (cartão cancelado volta como "A caminho") */
  pedirSegundaVia(entrada: z.infer<typeof cartaoPorIdSchema>): Promise<Cartao>
  /** PATCH /contas/{conta}/cartoes/{id}/limite (a soma dos limites não passa do total da empresa) */
  ajustarLimite(entrada: z.infer<typeof ajustarLimiteCartaoSchema>): Promise<Cartao>
}
