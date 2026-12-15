import { z } from 'zod'
import { contaSchema, identificadorSchema } from './comum.ts'

export const meioPagamentoLinkSchema = z.enum(['boleto', 'pix', 'cartao'])
export const situacaoLinkSchema = z.enum(['ativo', 'pago', 'expirado', 'desativado'])
export const novoLinkPagamentoSchema = z.object({
  descricao: z.string().trim().min(1, 'Informe a descrição.').max(180),
  valor: z.number().min(0.01).max(99_999_999.99).multipleOf(0.01).optional(),
  validade: z.iso.date(),
  meios: z
    .array(meioPagamentoLinkSchema)
    .min(1, 'Escolha um meio de pagamento.')
    .max(3)
    .refine((meios) => new Set(meios).size === meios.length),
})

export const linkPagamentoSchema = novoLinkPagamentoSchema.extend({
  id: identificadorSchema,
  url: z.url({ protocol: /^https$/, hostname: /^pagar\.exemplo$/ }),
  situacao: situacaoLinkSchema,
})

export const criarLinkSchema = contaSchema.extend({
  solicitacaoId: identificadorSchema,
  dados: novoLinkPagamentoSchema,
})
export const desativarLinkSchema = contaSchema.extend({ id: identificadorSchema })

export type MeioPagamentoLink = z.infer<typeof meioPagamentoLinkSchema>
export type LinkPagamento = z.infer<typeof linkPagamentoSchema>

export interface LinksPagamentoServico {
  /** GET /contas/{conta}/cobranca/links */
  listar(entrada: z.infer<typeof contaSchema>): Promise<LinkPagamento[]>
  /** POST /contas/{conta}/cobranca/links */
  criar(entrada: z.infer<typeof criarLinkSchema>): Promise<LinkPagamento>
  /** PATCH /contas/{conta}/cobranca/links/{id}/desativacao */
  desativar(entrada: z.infer<typeof desativarLinkSchema>): Promise<LinkPagamento>
}
