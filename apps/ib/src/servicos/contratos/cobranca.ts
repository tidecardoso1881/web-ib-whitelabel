import { z } from 'zod'
import { diaUtil, documentoPagadorValido } from '@/features/cobranca/comum/regrasBoleto'
import {
  contaSchema,
  filtrosPaginaSchema,
  identificadorSchema,
  paginaSchema,
  textoSchema,
} from './comum'

export const statusBoletoSchema = z.enum([
  'a-vencer',
  'vencido',
  'pago',
  'protestado',
  'negativado',
  'negociado',
  'cancelado',
])
const tipoBoletoSchema = z.enum(['simples', 'parcelado', 'recorrente'])
const vencimentoSchema = z.iso.date().refine(diaUtil, 'Escolha um dia útil.')
const valorSchema = z.number().min(1).max(99_999_999.99).multipleOf(0.01)
const solicitacaoIdSchema = identificadorSchema.max(100)

export const encargosBoletoSchema = z.object({
  juros: z.number().min(0).max(1),
  multa: z.number().min(0).max(2),
  desconto: z.number().min(0).max(99),
  descontoAte: z.iso.date().optional(),
})

export const encargosPadrao = { juros: 1, multa: 2, desconto: 0 } satisfies EncargosBoleto

export const cedenteSchema = z.object({ id: identificadorSchema, nome: textoSchema })
export const novoPagadorSchema = z.object({
  nome: z.string().trim().min(3).max(100),
  documento: z.string().trim().max(18).refine(documentoPagadorValido, 'Confira o CPF ou CNPJ.'),
  email: z.email().max(120),
  cep: z.string().regex(/^\d{5}-?\d{3}$/, 'Informe um CEP de 8 números.'),
  endereco: z.string().trim().min(3).max(180),
})

const telefonePagadorSchema = z
  .string()
  .trim()
  .max(20)
  .regex(/^(?:\(\d{2}\)|\d{2})\s?\d{4,5}-?\d{4}$/, 'Informe o telefone com DDD.')
export const dadosCadastroPagadorSchema = novoPagadorSchema.extend({
  telefone: telefonePagadorSchema,
})
export const nomeGrupoPagadoresSchema = z.string().trim().min(1, 'Informe o nome do grupo.').max(60)
export const pagadorSchema = novoPagadorSchema.extend({
  id: identificadorSchema,
  grupo: textoSchema,
  telefone: telefonePagadorSchema.optional(),
})

export const salvarPagadorSchema = contaSchema.extend({
  id: identificadorSchema.optional(),
  dados: dadosCadastroPagadorSchema,
})
export const criarGrupoPagadoresSchema = contaSchema.extend({ nome: nomeGrupoPagadoresSchema })
export const adicionarPagadoresAoGrupoSchema = contaSchema.extend({
  grupo: nomeGrupoPagadoresSchema,
  ids: z.array(identificadorSchema).min(1).max(100),
})
const eventoBoletoSchema = z.object({ descricao: textoSchema, data: z.iso.datetime() })

export const boletoSchema = z.object({
  id: identificadorSchema,
  nossoNumero: z.string().regex(/^\d{10}$/),
  cedente: cedenteSchema,
  pagador: pagadorSchema,
  tipo: tipoBoletoSchema,
  parcela: z
    .object({ numero: z.number().int().positive(), total: z.number().int().positive() })
    .optional(),
  serieId: identificadorSchema.optional(),
  valor: valorSchema,
  valorPago: z.number().nonnegative().optional(),
  vencimento: z.iso.date(),
  descricao: textoSchema,
  encargos: encargosBoletoSchema,
  status: statusBoletoSchema,
  emitidoEm: z.iso.datetime(),
  pagoEm: z.iso.datetime().optional(),
  linhaDigitavel: z.string().regex(/^\d{47}$/),
  codigoBarras: z.string().regex(/^\d{44}$/),
  historico: z.array(eventoBoletoSchema),
})

export const dadosEmissaoBoletoSchema = z
  .object({
    cedenteId: identificadorSchema,
    tipo: tipoBoletoSchema,
    valor: valorSchema,
    vencimento: vencimentoSchema,
    descricao: z.string().trim().min(1).max(180),
    encargos: encargosBoletoSchema,
  })
  .superRefine(({ vencimento, encargos }, contexto) => {
    if (encargos.desconto > 0 && (!encargos.descontoAte || encargos.descontoAte > vencimento)) {
      contexto.addIssue({
        code: 'custom',
        path: ['encargos', 'descontoAte'],
        message: 'Informe uma data de desconto até o vencimento.',
      })
    }
  })

const emitirSchema = contaSchema.extend({
  solicitacaoId: solicitacaoIdSchema,
  pagador: z.discriminatedUnion('tipo', [
    z.object({ tipo: z.literal('cadastrado'), id: identificadorSchema }),
    z.object({ tipo: z.literal('novo'), dados: novoPagadorSchema, salvar: z.boolean() }),
  ]),
  boletos: z.array(dadosEmissaoBoletoSchema).min(1).max(120),
})

const filtroStatusSchema = z.union([statusBoletoSchema, z.literal('recorrencias')])
const listarSchema = contaSchema
  .extend({
    ...filtrosPaginaSchema.shape,
    status: filtroStatusSchema.optional(),
    busca: z.string().trim().max(100).optional(),
    cedenteId: identificadorSchema.optional(),
    de: z.iso.date().optional(),
    ate: z.iso.date().optional(),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate, { path: ['ate'] })
const paginaBoletosSchema = paginaSchema(boletoSchema).extend({
  contagens: z.partialRecord(
    statusBoletoSchema.or(z.enum(['todos', 'recorrencias'])),
    z.number().int().nonnegative(),
  ),
})
const obterSchema = contaSchema.extend({ id: identificadorSchema })
const periodoSchema = z.union([z.literal(7), z.literal(15), z.literal(30), z.literal('total')])
const resumoEntradaSchema = contaSchema.extend({
  periodo: periodoSchema,
  cedenteId: identificadorSchema.optional(),
})
const totalSchema = z.object({
  quantidade: z.number().int().nonnegative(),
  valor: z.number().nonnegative(),
})
const resumoSchema = z.object({
  aVencer: totalSchema,
  vencidos: totalSchema,
  pagos: totalSchema,
  recebidosPorDia: z.array(z.object({ dia: z.iso.date(), valor: z.number().nonnegative() })),
  proximosVencimentos: z.array(boletoSchema),
  pagadoresEmAtraso: z.array(
    z.object({
      id: identificadorSchema,
      nome: textoSchema,
      grupo: textoSchema,
      valor: z.number(),
      boletoId: identificadorSchema,
    }),
  ),
  gruposEmAtraso: z.array(z.object({ grupo: textoSchema, valor: z.number() })),
})

const acaoSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('cancelar') }),
  z.object({ tipo: z.literal('prorrogar'), vencimento: vencimentoSchema }),
  z.object({ tipo: z.literal('enviar-email') }),
  z.object({ tipo: z.literal('exportar') }),
  z.object({ tipo: z.literal('simular-pagamento') }),
  z.object({ tipo: z.literal('protestar') }),
  z.object({ tipo: z.literal('negativar') }),
  z.object({ tipo: z.literal('abater'), valor: valorSchema }),
  z.object({ tipo: z.literal('trocar-cedente'), cedenteId: identificadorSchema }),
])
const acaoEmLoteSchema = contaSchema.extend({
  ids: z.array(identificadorSchema).min(1).max(120),
  acao: acaoSchema,
  instrucao: z
    .object({ usuario: identificadorSchema, solicitacaoId: solicitacaoIdSchema })
    .optional(),
})
const resultadoAcaoSchema = z.object({
  alterados: z.number().int().nonnegative(),
  boletos: z.array(boletoSchema),
  aprovacaoId: identificadorSchema.optional(),
})

export type Boleto = z.infer<typeof boletoSchema>
export type StatusBoleto = z.infer<typeof statusBoletoSchema>
export type TipoBoleto = z.infer<typeof tipoBoletoSchema>
export type FiltroStatusBoleto = z.infer<typeof filtroStatusSchema>
export type Cedente = z.infer<typeof cedenteSchema>
export type Pagador = z.infer<typeof pagadorSchema>
export type NovoPagador = z.infer<typeof novoPagadorSchema>
export type EncargosBoleto = z.infer<typeof encargosBoletoSchema>
export type DadosEmissaoBoleto = z.infer<typeof dadosEmissaoBoletoSchema>
export type EmitirBoletos = z.infer<typeof emitirSchema>
export type FiltrosBoletos = z.infer<typeof listarSchema>
export type PeriodoCobranca = z.infer<typeof periodoSchema>
export type ResumoCarteira = z.infer<typeof resumoSchema>
export type AcaoBoleto = z.infer<typeof acaoSchema>
export type AcaoEmLoteBoleto = z.infer<typeof acaoEmLoteSchema>
export type ResultadoAcaoBoleto = z.infer<typeof resultadoAcaoSchema>

export const schemasCobranca = {
  emitirSchema,
  listarSchema,
  paginaBoletosSchema,
  obterSchema,
  resumoEntradaSchema,
  resumoSchema,
  acaoSchema,
  acaoEmLoteSchema,
  resultadoAcaoSchema,
}

export interface CobrancaServico {
  /** GET /contas/{conta}/cobranca/boletos?status=&busca=&cedenteId=&de=&ate=&pagina=&tamanho= */
  listarBoletos(entrada: FiltrosBoletos): Promise<z.infer<typeof paginaBoletosSchema>>
  /** GET /contas/{conta}/cobranca/boletos/{id} */
  obterBoleto(entrada: z.infer<typeof obterSchema>): Promise<Boleto>
  /** POST /contas/{conta}/cobranca/boletos */
  emitir(entrada: EmitirBoletos): Promise<Boleto[]>
  /** POST /contas/{conta}/cobranca/boletos/acoes */
  acaoEmLote(entrada: AcaoEmLoteBoleto): Promise<ResultadoAcaoBoleto>
  /** GET /contas/{conta}/cobranca/resumo?periodo=&cedenteId= */
  resumoCarteira(entrada: z.infer<typeof resumoEntradaSchema>): Promise<ResumoCarteira>
  /** GET /contas/{conta}/cobranca/cedentes */
  listarCedentes(entrada: z.infer<typeof contaSchema>): Promise<Cedente[]>
  /** GET /contas/{conta}/cobranca/pagadores */
  listarPagadores(entrada: z.infer<typeof contaSchema>): Promise<Pagador[]>
  /** POST /contas/{conta}/cobranca/pagadores ou PUT /contas/{conta}/cobranca/pagadores/{id} */
  salvarPagador(entrada: z.infer<typeof salvarPagadorSchema>): Promise<Pagador>
  /** GET /contas/{conta}/cobranca/grupos-de-pagadores */
  listarGruposPagadores(entrada: z.infer<typeof contaSchema>): Promise<string[]>
  /** POST /contas/{conta}/cobranca/grupos-de-pagadores */
  criarGrupoPagadores(entrada: z.infer<typeof criarGrupoPagadoresSchema>): Promise<string>
  /** PUT /contas/{conta}/cobranca/grupos-de-pagadores/{grupo}/pagadores */
  adicionarPagadoresAoGrupo(
    entrada: z.infer<typeof adicionarPagadoresAoGrupoSchema>,
  ): Promise<Pagador[]>
}
