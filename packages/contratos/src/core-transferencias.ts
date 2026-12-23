import { z } from 'zod'
import { tipoPendenciaSchema } from './aprovacoes.ts'
import { identificadorSchema, paginaSchema, textoSchema } from './comum.ts'
import { centavosPositivosSchema, centavosSchema } from './core-comum.ts'
import { inteiroConsultaSchema, operacaoCoreSchema } from './core-contas.ts'

// Contrato da transferência interna (TEF) do core: imediata, consulta de titular, leituras e
// agendamento. Fontes: SDD-04 (4.2, 4.3, 4.4 e 7) e o mapa de aderência
// `gestao-projeto/arquitetura/core-mapa-aderencia-transferencias.md` (item T-0a, seções 2 a 4).
// Só a TEF (mesmo parceiro): TED, favorecidos e limites ficam fora (T-0b e depois).
// `confirmacao` NÃO entra aqui: vira obrigatória em T-0c, quando existir no Core (TP-2).
// Convenção do core: na entrada, dinheiro leva o sufixo `Centavos`; tudo em centavos inteiros (R-01).
// A rota antiga `POST /core/v1/transferencias` (`transferenciaCoreSchema`) não muda (TP-10).

/** Só TEF nesta etapa. A TED amplia o enum depois, sem mudar o pedido. */
export const canalTransferenciaCoreSchema = z.literal('TEF')

export const situacaoTransferenciaCoreSchema = z.enum([
  'aguardando_aprovacao',
  'agendada',
  'efetivada',
  'devolvida',
  'cancelada',
  'reprovada',
  'expirada',
  'falhou',
])

const agenciaDestinoSchema = z
  .string()
  .trim()
  .regex(/^\d{1,8}(?:-[\dXx])?$/)
const numeroDestinoSchema = z
  .string()
  .trim()
  .regex(/^\d{1,20}(?:-[\dXx])?$/)

/** Destino informado pelo cliente: o Core confere cada campo com o titular da conta (R4-04). */
export const destinoCoreSchema = z.strictObject({
  banco: z.string().regex(/^\d{3}$/),
  agencia: agenciaDestinoSchema,
  numero: numeroDestinoSchema,
  tipoConta: z.enum(['corrente', 'poupanca', 'pagamento']),
  nome: textoSchema,
  /** Só dígitos: CPF (11) ou CNPJ (14). */
  documento: z.string().regex(/^(?:\d{11}|\d{14})$/),
})
/** Destino na resposta: o documento sai mascarado (SDD-03 C-24), nunca inteiro. */
export const destinoMascaradoCoreSchema = destinoCoreSchema.extend({ documento: z.string() })

/**
 * Pedido de TEF, `POST /core/v1/contas/{conta}/transferencias` (a conta do caminho é a origem).
 * `data` de hoje é imediata; futura (até 365 dias) é agendada, sem reserva de saldo (R4-32).
 * Quem confere o intervalo da data é o servidor, que tem o relógio.
 */
export const novaTransferenciaCoreSchema = z.strictObject({
  canal: canalTransferenciaCoreSchema,
  destino: destinoCoreSchema,
  valorCentavos: centavosPositivosSchema,
  data: z.iso.date(),
  finalidade: textoSchema,
})

// ---------- Aprovação (CT-08, fora da sprint; publicada já para o contrato não quebrar depois) ----------
export const situacaoAprovacaoCoreSchema = z.enum([
  'pendente',
  'aprovada',
  'reprovada',
  'cancelada',
  'expirada',
])
export const aprovacaoCoreSchema = z.object({
  id: identificadorSchema,
  area: z.enum(['transacional', 'cobranca.gestao']),
  tipo: tipoPendenciaSchema,
  descricao: textoSchema,
  valorCentavos: centavosSchema.nonnegative(),
  situacao: situacaoAprovacaoCoreSchema,
  criadaEm: z.iso.datetime({ offset: true }),
  /** Nome, nunca o id do vínculo. */
  criadaPor: textoSchema,
  expiraEm: z.iso.datetime({ offset: true }),
  aprovacoesNecessarias: z.int().positive(),
  votos: z.array(
    z.object({
      nome: textoSchema,
      voto: z.enum(['aprovar', 'reprovar']),
      em: z.iso.datetime({ offset: true }),
      motivo: z.string().nullable(),
    }),
  ),
  podeDecidir: z.boolean(),
})

// ---------- Transferência ----------
export const transferenciaResumoCoreSchema = z.object({
  id: identificadorSchema,
  canal: canalTransferenciaCoreSchema,
  destino: destinoMascaradoCoreSchema,
  valorCentavos: centavosPositivosSchema,
  finalidade: textoSchema,
  dataEfetivacao: z.iso.date(),
  agendada: z.boolean(),
  situacao: situacaoTransferenciaCoreSchema,
  motivoSituacao: z.string().nullable(),
  /** Nome de quem iniciou, nunca o id do vínculo. */
  iniciadaPor: textoSchema,
  criadaEm: z.iso.datetime({ offset: true }),
})
export const transferenciaDetalheCoreSchema = transferenciaResumoCoreSchema.extend({
  eventos: z.array(
    z.object({
      situacao: situacaoTransferenciaCoreSchema,
      em: z.iso.datetime({ offset: true }),
      por: z.enum(['cliente', 'sistema', 'sinergia']),
      motivo: z.string().nullable(),
    }),
  ),
  /** Só quando efetivada. */
  operacao: operacaoCoreSchema.nullable(),
  aprovacao: aprovacaoCoreSchema.nullable(),
})

/** Resposta de `contas.transferencias.criar`: as três variantes já, para não quebrar depois. */
export const resultadoTransferenciaCoreSchema = z.discriminatedUnion('resultado', [
  z.object({
    resultado: z.literal('efetivada'),
    transferencia: transferenciaResumoCoreSchema,
    operacao: operacaoCoreSchema,
  }),
  z.object({ resultado: z.literal('agendada'), transferencia: transferenciaResumoCoreSchema }),
  z.object({
    resultado: z.literal('aprovacao'),
    transferencia: transferenciaResumoCoreSchema,
    aprovacao: aprovacaoCoreSchema,
  }),
])

/** Caminho de `obter` e `cancelar`: a conta e o id da transferência. */
export const transferenciaCaminhoCoreSchema = z.strictObject({
  conta: identificadorSchema,
  id: identificadorSchema,
})

/**
 * Filtros da lista (a query chega como texto). `de` e `ate` valem sobre `dataEfetivacao`.
 * `pagina` padrão 1; `tamanho` padrão 20, máximo 100 (como o extrato).
 */
export const filtrosTransferenciasCoreSchema = z
  .strictObject({
    situacao: situacaoTransferenciaCoreSchema.optional(),
    de: z.iso.date().optional(),
    ate: z.iso.date().optional(),
    pagina: inteiroConsultaSchema.pipe(z.int().positive()).optional(),
    tamanho: inteiroConsultaSchema.pipe(z.int().positive().max(100)).optional(),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate)
  .describe('Quando as duas datas vêm, `de` não pode ser depois de `ate`.')

export const paginaTransferenciasCoreSchema = paginaSchema(transferenciaResumoCoreSchema).extend({
  totais: z.object({
    enviadoCentavos: centavosSchema.nonnegative(),
    agendadoCentavos: centavosSchema.nonnegative(),
    aguardandoAprovacaoCentavos: centavosSchema.nonnegative(),
  }),
})

// ---------- Consulta de titular ----------
/** `GET .../transferencias/titular?agencia&numero`: dentro do mesmo parceiro. */
export const consultarTitularCoreSchema = z.strictObject({
  agencia: agenciaDestinoSchema,
  numero: numeroDestinoSchema,
})
export const titularCoreSchema = z.object({
  destino: destinoMascaradoCoreSchema,
  /** A conta é da mesma empresa de quem consulta (Multicontas). */
  propria: z.boolean(),
})

// ---------- Execução dos agendados (só em demo) ----------
/**
 * `POST /core/v1/admin/agendados/executar`. `data` (padrão: hoje no relógio do Core) e `tentativa`
 * (1 a 3, as três do dia) existem para o teste conduzir o relógio; só com `CORE_AMBIENTE=demo` (TP-4).
 */
export const executarAgendadosCoreSchema = z.strictObject({
  data: z.iso.date().optional(),
  tentativa: z.int().min(1).max(3).optional(),
})
export const resultadoExecucaoAgendadosCoreSchema = z.object({
  executadas: z.int().nonnegative(),
  falharam: z.int().nonnegative(),
  adiadas: z.int().nonnegative(),
})

export type NovaTransferenciaCore = z.infer<typeof novaTransferenciaCoreSchema>
export type DestinoCore = z.infer<typeof destinoCoreSchema>
export type SituacaoTransferenciaCore = z.infer<typeof situacaoTransferenciaCoreSchema>
export type TransferenciaResumoCore = z.infer<typeof transferenciaResumoCoreSchema>
export type TransferenciaDetalheCore = z.infer<typeof transferenciaDetalheCoreSchema>
export type ResultadoTransferenciaCore = z.infer<typeof resultadoTransferenciaCoreSchema>
export type FiltrosTransferenciasCore = z.infer<typeof filtrosTransferenciasCoreSchema>
export type PaginaTransferenciasCore = z.infer<typeof paginaTransferenciasCoreSchema>
export type ConsultarTitularCore = z.infer<typeof consultarTitularCoreSchema>
export type TitularCore = z.infer<typeof titularCoreSchema>
export type ExecutarAgendadosCore = z.infer<typeof executarAgendadosCoreSchema>
