import { z } from 'zod'
import {
  contaSchema,
  dataLancamentoSchema,
  filtrosPaginaSchema,
  identificadorSchema,
  paginaSchema,
  textoSchema,
} from './comum.ts'

export const canalLancamentoSchema = z.enum([
  'Pix',
  'TED',
  'TEF',
  'Boleto',
  'Convênio',
  'Cartão',
  'Crédito',
  'Cobrança',
  'Tarifa',
])
export const statusLancamentoSchema = z.enum(['efetivado', 'futuro', 'cancelado'])
export const movimentoLancamentoSchema = z.enum(['tudo', 'entradas', 'saidas', 'futuros'])

export const lancamentoSchema = z.object({
  id: identificadorSchema,
  data: dataLancamentoSchema,
  canal: canalLancamentoSchema,
  tipo: textoSchema,
  contraparte: textoSchema,
  valor: z.number(),
  status: statusLancamentoSchema,
  origem: z.object({ modulo: identificadorSchema, id: identificadorSchema }).optional(),
})

export const listarLancamentosSchema = contaSchema
  .extend({
    ...filtrosPaginaSchema.shape,
    de: z.iso.date().optional(),
    ate: z.iso.date().optional(),
    canal: canalLancamentoSchema.optional(),
    canais: z.array(canalLancamentoSchema).max(canalLancamentoSchema.options.length).optional(),
    tipo: textoSchema.optional(),
    status: statusLancamentoSchema.optional(),
    movimento: movimentoLancamentoSchema.optional(),
    min: z.number().nonnegative().optional(),
    max: z.number().nonnegative().optional(),
    q: textoSchema.optional(),
    incluirFuturosAposFim: z.boolean().optional(),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate, { path: ['ate'] })
  .refine(({ min, max }) => min === undefined || max === undefined || min <= max, { path: ['max'] })

export const paginaLancamentosSchema = paginaSchema(lancamentoSchema).extend({
  entradas: z.number().nonnegative(),
  saidas: z.number().nonnegative(),
})
export const obterLancamentoSchema = contaSchema.extend({ id: identificadorSchema })
export const registrarLancamentoSchema = contaSchema.extend({
  lancamento: lancamentoSchema.partial({ id: true }),
})
export const saldoSchema = z.object({ saldo: z.number() })

export type Lancamento = z.infer<typeof lancamentoSchema>
export type FiltrosLancamentos = z.infer<typeof listarLancamentosSchema>
export type Conta = z.infer<typeof contaSchema>

export interface LancamentosServico {
  /** GET /contas/{conta}/lancamentos?de=&ate=&canal=&canais=&tipo=&status=&movimento=&min=&max=&q=&incluirFuturosAposFim=&pagina=&tamanho= */
  listar(entrada: FiltrosLancamentos): Promise<z.infer<typeof paginaLancamentosSchema>>
  /** GET /contas/{conta}/lancamentos/{id} */
  obter(entrada: z.infer<typeof obterLancamentoSchema>): Promise<Lancamento>
  /** POST /contas/{conta}/lancamentos */
  registrar(entrada: z.infer<typeof registrarLancamentoSchema>): Promise<Lancamento>
  /** GET /contas/{conta}/saldo */
  saldo(entrada: Conta): Promise<z.infer<typeof saldoSchema>>
}
