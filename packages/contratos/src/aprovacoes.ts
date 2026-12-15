import { z } from 'zod'
import {
  contaSchema,
  filtrosPaginaSchema,
  identificadorSchema,
  paginaSchema,
  textoSchema,
} from './comum.ts'
import { lancamentoSchema } from './lancamentos.ts'
import { LIMITE_LINHAS_LOTE, linhaLoteSchema, tipoLinhaLoteSchema } from './lotes.ts'

export const tipoPendenciaSchema = z.enum([
  'TED',
  'TEF',
  'Boleto',
  'Pix',
  'Lote',
  'Instrução de cobrança',
  'Troca de cedente',
  'Crédito',
])

const statusPendenciaSchema = z.enum(['pendente', 'aprovada', 'reprovada'])
const dataHoraSchema = z.iso.datetime({ offset: true })
const novoLancamentoSchema = lancamentoSchema.omit({ id: true, status: true })
const itemLoteSchema = novoLancamentoSchema.extend({
  numero: linhaLoteSchema.shape.numero,
  documento: linhaLoteSchema.shape.documento,
  canal: tipoLinhaLoteSchema,
  data: linhaLoteSchema.shape.data,
  valor: z.number().min(-99_999_999.99).max(-0.01).multipleOf(0.01),
})

export const pendenciaSchema = z.object({
  id: identificadorSchema,
  tipo: tipoPendenciaSchema,
  descricao: textoSchema,
  valor: z.number().nonnegative(),
  criadaEm: dataHoraSchema,
  criadaPor: textoSchema,
  status: statusPendenciaSchema,
  exemplo: z.literal(true).optional(),
  decididaPor: textoSchema.optional(),
  decididaEm: dataHoraSchema.optional(),
  motivo: textoSchema.optional(),
  lancamento: novoLancamentoSchema,
  itens: z.array(itemLoteSchema).min(1).max(LIMITE_LINHAS_LOTE).optional(),
  destinoContaId: identificadorSchema.optional(),
  agendada: z.boolean().optional(),
  devolucaoPix: z.object({ recebimentoId: identificadorSchema, motivo: textoSchema }).optional(),
})

export const listarAprovacoesSchema = contaSchema.extend({
  ...filtrosPaginaSchema.shape,
  status: statusPendenciaSchema.optional(),
  tipo: tipoPendenciaSchema.optional(),
})

export const paginaAprovacoesSchema = paginaSchema(pendenciaSchema).extend({
  /** Pendências por tipo para a conta inteira, independentemente dos filtros da lista. */
  pendentesPorTipo: z.partialRecord(tipoPendenciaSchema, z.number().int().nonnegative()),
})

export const enfileirarAprovacaoSchema = contaSchema.extend({
  pendencia: pendenciaSchema
    .pick({
      id: true,
      tipo: true,
      descricao: true,
      valor: true,
      lancamento: true,
      itens: true,
      exemplo: true,
      destinoContaId: true,
      agendada: true,
      devolucaoPix: true,
    })
    .partial({ id: true })
    .refine(
      ({ tipo, itens, valor }) =>
        !itens ||
        (tipo === 'Lote' &&
          Math.round(valor * 100) ===
            itens.reduce((total, item) => total - Math.round(item.valor * 100), 0)),
      { path: ['itens'], message: 'Confira os itens e o valor total do lote.' },
    ),
})

export const aprovarEmLoteSchema = contaSchema.extend({
  ids: z.array(identificadorSchema).min(1).max(100),
})

export const motivoReprovacaoSchema = z.string().trim().min(1).max(140)
export const reprovarAprovacoesSchema = aprovarEmLoteSchema.extend({
  motivo: motivoReprovacaoSchema,
})
export const decisoesAprovacoesSchema = z.array(pendenciaSchema)
export const exemplosAprovacoesSchema = z.array(pendenciaSchema).length(5)

export type TipoPendencia = z.infer<typeof tipoPendenciaSchema>
export type Pendencia = z.infer<typeof pendenciaSchema>
export type NovaPendencia = z.infer<typeof enfileirarAprovacaoSchema>['pendencia']
export type ItemLoteAprovacao = z.infer<typeof itemLoteSchema>

export const idLancamentoAprovacao = (id: string) => `aprovacao-${id}`

export interface AprovacoesServico {
  /** GET /contas/{conta}/aprovacoes?tipo=&status=&pagina=&tamanho= */
  listar(
    entrada: z.infer<typeof listarAprovacoesSchema>,
  ): Promise<z.infer<typeof paginaAprovacoesSchema>>
  /** POST /contas/{conta}/aprovacoes */
  enfileirar(entrada: z.infer<typeof enfileirarAprovacaoSchema>): Promise<Pendencia>
  /** POST /contas/{conta}/aprovacoes/exemplos */
  gerarExemplos(
    entrada: z.infer<typeof contaSchema>,
  ): Promise<z.infer<typeof exemplosAprovacoesSchema>>
  /** POST /contas/{conta}/aprovacoes/aprovar */
  aprovarEmLote(
    entrada: z.infer<typeof aprovarEmLoteSchema>,
  ): Promise<z.infer<typeof decisoesAprovacoesSchema>>
  /** POST /contas/{conta}/aprovacoes/reprovar */
  reprovar(
    entrada: z.infer<typeof reprovarAprovacoesSchema>,
  ): Promise<z.infer<typeof decisoesAprovacoesSchema>>
}
