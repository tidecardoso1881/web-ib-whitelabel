import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'
import { centavosSchema, chaveIdempotenciaSchema } from './core-comum.ts'
import { canalLancamentoSchema, lancamentoSchema } from './lancamentos.ts'

// Saldo e valor assinado do lançamento são expressos em centavos no core (R-01).
export const contaCoreSchema = z.object({
  id: identificadorSchema,
  agencia: identificadorSchema,
  numero: identificadorSchema,
  titular: textoSchema,
  saldo: centavosSchema.nonnegative(),
})
// `operacao`, `saldoApos` e `dataContabil` são opcionais na v1: o core simulado ainda não os envia.
export const lancamentoCoreSchema = lancamentoSchema.extend({
  conta: identificadorSchema,
  valor: centavosSchema,
  descricao: textoSchema,
  status: z.literal('efetivado'),
  operacao: identificadorSchema.optional(),
  saldoApos: centavosSchema.optional(),
  dataContabil: z.iso.date().optional(),
})
export const tiposOperacaoCore = [
  'transferencia',
  // TEF da rota nova `contas.transferencias.criar` (SDD-04 10.2). A rota antiga segue em `transferencia`.
  'tef',
  'ajuste',
  'compensacao_boleto',
  'estorno',
  'abertura',
  'migracao',
] as const
// Operação: conjunto de lançamentos que somam zero (partidas dobradas, R-08).
export const operacaoCoreSchema = z.object({
  id: identificadorSchema,
  tipo: z.enum(tiposOperacaoCore),
  estornoDe: identificadorSchema.nullable(),
  dataContabil: z.iso.date(),
  efetivadaEm: z.iso.datetime({ offset: true }),
  lancamentos: lancamentoCoreSchema.array().min(2),
})
// A chave pode vir no corpo (como hoje) ou no cabeçalho Idempotency-Key; se vierem as duas,
// o core confere se são iguais (SDD-00, 4.2).
export const transferenciaCoreSchema = z
  .strictObject({
    origem: identificadorSchema,
    destino: identificadorSchema,
    valorCentavos: z.int().positive(),
    descricao: textoSchema,
    idempotencia: chaveIdempotenciaSchema.optional(),
  })
  .refine(({ origem, destino }) => origem !== destino)
  .describe('A conta de destino precisa ser diferente da conta de origem.')
export const ajusteCoreSchema = z.strictObject({
  conta: identificadorSchema,
  tipo: z.enum(['credito', 'debito']),
  valorCentavos: z.int().positive(),
  motivo: textoSchema,
})
export const periodoCoreSchema = z
  .strictObject({
    de: z.iso.date().optional(),
    ate: z.iso.date().optional(),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate)
  .describe('Quando as duas datas vêm, `de` não pode ser depois de `ate`.')
export const comprovanteCoreSchema = z.object({
  id: identificadorSchema,
  transferencia: transferenciaCoreSchema,
  operacao: operacaoCoreSchema.optional(),
})
// ---------------------------------------------------------------------------------------------
// Saldo, extrato e lançamento (item C-0 do mapa core-mapa-aderencia-contas.md; SDD-03 4.1 e 4.3).
// Convenção do core: na entrada, dinheiro leva o sufixo `Centavos` (como `valorCentavos`); na
// saída, não (como `saldo` e `valor` de hoje). Tudo em centavos inteiros (R-01).

/** Inteiro da consulta (a query chega como texto). */
export const inteiroConsultaSchema = z
  .string()
  .regex(/^\d{1,15}$/)
  .transform(Number)
  .pipe(z.int().nonnegative())

/** Consulta de `contas.saldo`. Sem `em`, o saldo de agora. `em` no futuro: `400 entrada_invalida`. */
export const consultaSaldoCoreSchema = z.strictObject({
  em: z.iso.date().optional(),
})

/**
 * Saldo da conta (CC-H06). `saldo` é o contábil (Q11); `disponivel = saldo - bloqueado` (C-06).
 * Sprint 1 (P-9): não há bloqueio de saldo, então `bloqueado` vem 0 e `disponivel` é igual a
 * `saldo`. Os campos já existem para o contrato não mudar quando o bloqueio chegar (onda 2).
 * Com `em`, `saldo` é o do fim daquele dia; `bloqueado` e `disponivel` são os de agora (C-07).
 */
export const saldoCoreSchema = z.object({
  conta: identificadorSchema,
  saldo: centavosSchema.nonnegative(),
  bloqueado: centavosSchema.nonnegative(),
  disponivel: centavosSchema.nonnegative(),
  /** `null` = agora; data = saldo no fim daquele dia contábil. */
  em: z.iso.date().nullable(),
})

/**
 * Lançamento como sai no extrato e na leitura individual (CC-H08, CC-H09; P-11): os campos de
 * `lancamentoCoreSchema`, com `operacao`, `saldoApos` e `dataContabil` obrigatórios.
 */
export const lancamentoExtratoCoreSchema = lancamentoCoreSchema.extend({
  operacao: identificadorSchema,
  saldoApos: centavosSchema.nonnegative(),
  dataContabil: z.iso.date(),
})

/**
 * Filtros do extrato (CC-H08; SDD-03 C-11 a C-14), todos combinados com "e".
 * `canais` vem separado por vírgula (`canais=Pix,TED`). `minCentavos` e `maxCentavos` valem
 * sobre o valor absoluto, pontas incluídas. `pagina` padrão 1; `tamanho` padrão 20, máximo 100.
 * `ateVersao` (P-10): ausente na primeira página; nas seguintes, repita o `ateVersao` que veio
 * na primeira resposta, e o core filtra `versao_conta <= ateVersao`. Assim nenhum lançamento
 * se repete nem some entre páginas; lançamento novo só aparece numa consulta nova.
 */
export const filtrosExtratoCoreSchema = z
  .strictObject({
    de: z.iso
      .date()
      .describe(
        'Início do período (AAAA-MM-DD). Sem datas, o extrato cobre os últimos 30 dias; o período máximo é de 366 dias por consulta. Quem aplica a regra é o servidor.',
      )
      .optional(),
    ate: z.iso
      .date()
      .describe(
        'Fim do período (AAAA-MM-DD). Sem datas, o extrato cobre os últimos 30 dias; o período máximo é de 366 dias por consulta. Quem aplica a regra é o servidor.',
      )
      .optional(),
    canais: z
      .string()
      .min(1)
      .max(200)
      .transform((texto) => texto.split(','))
      .pipe(z.array(canalLancamentoSchema).min(1).max(canalLancamentoSchema.options.length))
      .optional(),
    tipo: textoSchema.optional(),
    movimento: z.enum(['tudo', 'entradas', 'saidas']).optional(),
    minCentavos: inteiroConsultaSchema.optional(),
    maxCentavos: inteiroConsultaSchema.optional(),
    q: z.string().trim().min(1).max(100).optional(),
    pagina: inteiroConsultaSchema.pipe(z.int().positive()).optional(),
    tamanho: inteiroConsultaSchema.pipe(z.int().positive().max(100)).optional(),
    ateVersao: inteiroConsultaSchema.optional(),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate, { path: ['ate'] })
  .refine(
    ({ minCentavos, maxCentavos }) =>
      minCentavos === undefined || maxCentavos === undefined || minCentavos <= maxCentavos,
    { path: ['maxCentavos'] },
  )
  .describe(
    '`de` não pode ser depois de `ate`, nem `minCentavos` maior que `maxCentavos`. Nas páginas seguintes, repita o `ateVersao` da primeira resposta.',
  )

/**
 * Página do extrato (CC-H08). `total`, `entradas` e `saidas` são do conjunto filtrado inteiro,
 * não só da página; `saldoInicial` e `saldoFinal` são da conta no período, sem os outros
 * filtros (C-14). `de` e `ate` são o período efetivo, já com o padrão aplicado (C-11).
 * `ateVersao` é o corte fixo da consulta (P-10): a maior `versao_conta` da conta na primeira
 * página (0 se a conta não tem lançamento), ou o valor recebido nas seguintes.
 */
export const paginaExtratoCoreSchema = z.object({
  itens: z.array(lancamentoExtratoCoreSchema),
  total: z.int().nonnegative(),
  pagina: z.int().positive(),
  tamanho: z.int().positive().max(100),
  de: z.iso.date(),
  ate: z.iso.date(),
  entradas: centavosSchema.nonnegative(),
  saidas: centavosSchema.nonnegative(),
  saldoInicial: centavosSchema.nonnegative(),
  saldoFinal: centavosSchema.nonnegative(),
  ateVersao: z.int().nonnegative(),
})

export type ContaCore = z.infer<typeof contaCoreSchema>
export type LancamentoCore = z.infer<typeof lancamentoCoreSchema>
export type OperacaoCore = z.infer<typeof operacaoCoreSchema>
export type TipoOperacaoCore = OperacaoCore['tipo']
export type TransferenciaCore = z.infer<typeof transferenciaCoreSchema>
export type AjusteCore = z.infer<typeof ajusteCoreSchema>
export type PeriodoCore = z.infer<typeof periodoCoreSchema>
export type ComprovanteCore = z.infer<typeof comprovanteCoreSchema>
export type ConsultaSaldoCore = z.infer<typeof consultaSaldoCoreSchema>
export type SaldoCore = z.infer<typeof saldoCoreSchema>
export type LancamentoExtratoCore = z.infer<typeof lancamentoExtratoCoreSchema>
/** Filtros já convertidos (números e lista de canais), como o core os recebe. */
export type FiltrosExtratoCore = z.output<typeof filtrosExtratoCoreSchema>
/** Filtros como vão na URL (tudo texto). */
export type ConsultaExtratoCore = z.input<typeof filtrosExtratoCoreSchema>
export type PaginaExtratoCore = z.infer<typeof paginaExtratoCoreSchema>
