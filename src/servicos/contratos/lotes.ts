import { z } from 'zod'
import { detectChaveTipo } from '@/features/pix/lib/chave'
import { bancosTransferencia } from '@/features/transferencias/comum/destino'
import { contaSchema, identificadorSchema, textoSchema } from './comum'
import { BANCO_PROPRIO, destinoTransferenciaSchema } from './transferencias'

export const LIMITE_LINHAS_LOTE = 500
export const tipoLinhaLoteSchema = z.enum(['TED', 'TEF', 'Pix'])

export const linhaLoteSchema = destinoTransferenciaSchema
  .omit({ tipoConta: true })
  .extend({
    numero: z.number().int().positive().max(LIMITE_LINHAS_LOTE),
    nome: textoSchema.max(120),
    banco: destinoTransferenciaSchema.shape.banco
      .refine(
        (codigo) => bancosTransferencia.some((banco) => banco.value === codigo),
        'Banco desconhecido.',
      )
      .or(z.literal('')),
    agencia: destinoTransferenciaSchema.shape.agencia.or(z.literal('')),
    conta: destinoTransferenciaSchema.shape.conta.or(z.literal('')),
    tipo: tipoLinhaLoteSchema,
    chavePix: z
      .string()
      .trim()
      .max(77)
      .refine((chave) => detectChaveTipo(chave) !== null, 'Chave Pix inválida.')
      .optional(),
    valor: z
      .number()
      .min(0.01, 'Informe um valor maior que zero.')
      .max(99_999_999.99)
      .multipleOf(0.01),
    data: z.iso.date(),
    descricao: textoSchema.max(180),
  })
  .superRefine(({ tipo, banco, agencia, conta, chavePix }, contexto) => {
    if (tipo !== 'Pix' || !chavePix) {
      for (const [campo, valor, rotulo] of [
        ['banco', banco, 'o banco'],
        ['agencia', agencia, 'a agência'],
        ['conta', conta, 'a conta'],
      ] as const) {
        if (!valor)
          contexto.addIssue({ code: 'custom', path: [campo], message: `Informe ${rotulo}.` })
      }
    }
    if (banco && tipo === 'TEF' && banco !== BANCO_PROPRIO) {
      contexto.addIssue({
        code: 'custom',
        path: ['banco'],
        message: 'Para TEF, informe o banco da demonstração.',
      })
    }
    if (tipo === 'TED' && banco === BANCO_PROPRIO) {
      contexto.addIssue({
        code: 'custom',
        path: ['banco'],
        message: 'Para transferir dentro do banco, escolha TEF.',
      })
    }
    if (tipo !== 'Pix' && chavePix) {
      contexto.addIssue({
        code: 'custom',
        path: ['chavePix'],
        message: 'Preencha a chave apenas em pagamentos Pix.',
      })
    }
  })

const retornoLinhaLoteSchema = z.object({
  numero: linhaLoteSchema.shape.numero,
  nome: linhaLoteSchema.shape.nome,
  tipo: tipoLinhaLoteSchema,
  data: linhaLoteSchema.shape.data,
  valor: linhaLoteSchema.shape.valor,
  situacao: z.enum(['aguardando-aprovacao', 'efetivado', 'agendado', 'reprovado']),
})

export const loteSchema = z.object({
  id: identificadorSchema,
  nomeArquivo: z.string().trim().min(1).max(255),
  enviadoEm: z.iso.datetime({ offset: true }),
  valorTotal: z.number().positive(),
  situacao: z.enum(['aguardando-aprovacao', 'processado', 'reprovado']),
  linhas: z.array(retornoLinhaLoteSchema).min(1).max(LIMITE_LINHAS_LOTE),
  motivoReprovacao: textoSchema.optional(),
})

export const enviarLoteSchema = contaSchema.extend({
  solicitacaoId: identificadorSchema.max(100),
  nomeArquivo: loteSchema.shape.nomeArquivo,
  linhas: z
    .array(linhaLoteSchema)
    .min(1)
    .max(LIMITE_LINHAS_LOTE)
    .refine(
      (linhas) => new Set(linhas.map(({ numero }) => numero)).size === linhas.length,
      'Há números de linha duplicados.',
    ),
})

export type LinhaLote = z.infer<typeof linhaLoteSchema>
export type RetornoLinhaLote = z.infer<typeof retornoLinhaLoteSchema>
export type Lote = z.infer<typeof loteSchema>

export interface LotesServico {
  /** GET /contas/{conta}/transferencias/lotes */
  listar(entrada: z.infer<typeof contaSchema>): Promise<Lote[]>
  /** POST /contas/{conta}/transferencias/lotes */
  enviar(entrada: z.infer<typeof enviarLoteSchema>): Promise<Lote>
}
