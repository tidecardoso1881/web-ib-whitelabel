import { z } from 'zod'
import {
  contaSchema,
  filtrosPaginaSchema,
  identificadorSchema,
  paginaSchema,
  textoSchema,
} from './comum'
import { lancamentoSchema } from './lancamentos'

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

export const pendenciaSchema = z.object({
  id: identificadorSchema,
  tipo: tipoPendenciaSchema,
  descricao: textoSchema,
  valor: z.number().nonnegative(),
  criadaEm: dataHoraSchema,
  criadaPor: textoSchema,
  status: statusPendenciaSchema,
  decididaPor: textoSchema.optional(),
  decididaEm: dataHoraSchema.optional(),
  motivo: textoSchema.optional(),
  lancamento: lancamentoSchema.omit({ id: true, status: true }),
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
      destinoContaId: true,
      agendada: true,
      devolucaoPix: true,
    })
    .partial({ id: true }),
})

export const aprovarEmLoteSchema = contaSchema.extend({
  ids: z.array(identificadorSchema).min(1).max(100),
})

export const motivoReprovacaoSchema = z.string().trim().min(1).max(140)
export const reprovarAprovacoesSchema = aprovarEmLoteSchema.extend({
  motivo: motivoReprovacaoSchema,
})
export const decisoesAprovacoesSchema = z.array(pendenciaSchema)

export type TipoPendencia = z.infer<typeof tipoPendenciaSchema>
export type Pendencia = z.infer<typeof pendenciaSchema>
export type NovaPendencia = z.infer<typeof enfileirarAprovacaoSchema>['pendencia']

export const idLancamentoAprovacao = (id: string) => `aprovacao-${id}`

export interface AprovacoesServico {
  /** GET /contas/{conta}/aprovacoes?tipo=&status=&pagina=&tamanho= */
  listar(
    entrada: z.infer<typeof listarAprovacoesSchema>,
  ): Promise<z.infer<typeof paginaAprovacoesSchema>>
  /** POST /contas/{conta}/aprovacoes */
  enfileirar(entrada: z.infer<typeof enfileirarAprovacaoSchema>): Promise<Pendencia>
  /** POST /contas/{conta}/aprovacoes/aprovar */
  aprovarEmLote(
    entrada: z.infer<typeof aprovarEmLoteSchema>,
  ): Promise<z.infer<typeof decisoesAprovacoesSchema>>
  /** POST /contas/{conta}/aprovacoes/reprovar */
  reprovar(
    entrada: z.infer<typeof reprovarAprovacoesSchema>,
  ): Promise<z.infer<typeof decisoesAprovacoesSchema>>
}
