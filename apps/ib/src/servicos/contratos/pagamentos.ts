import { z } from 'zod'
import { isValidCnpj } from '@/features/pix/lib/chave'
import { contaSchema, dataLancamentoSchema, identificadorSchema, textoSchema } from './comum'
import { resultadoTransferenciaSchema } from './transferencias'

/** Pagamento de boleto, convênio (consumo e tributos) e DARF (E7 · H7.4 e H7.5). Valores fictícios. */
export const tipoDocumentoPagamentoSchema = z.enum(['boleto', 'convenio', 'darf'])

export const documentoPagamentoSchema = z.object({
  tipo: tipoDocumentoPagamentoSchema,
  /** Só os dígitos da linha lida (vazio no DARF digitado). */
  linha: z.string().max(60),
  beneficiario: textoSchema,
  /** Documento do beneficiário com o miolo escondido. */
  documento: textoSchema,
  /** Água, Energia, Telefonia, Prefeitura, DAS ou DARF. */
  categoria: textoSchema.optional(),
  /** aaaa-mm-dd */
  vencimento: z.iso.date(),
  valor: z.number().positive(),
  multa: z.number().nonnegative(),
  juros: z.number().nonnegative(),
  total: z.number().positive(),
  vencido: z.boolean(),
  diasAtraso: z.number().int().nonnegative(),
})

export const consultarCodigoSchema = contaSchema.extend({
  codigo: z.string().trim().min(1).max(80),
})

export const exemplosPagamentoSchema = contaSchema.extend({
  tipo: z.enum(['boleto', 'convenio']),
})

export const darfSchema = z.object({
  receita: z.string().regex(/^\d{4}$/, 'Informe o código da receita com 4 números.'),
  /** aaaa-mm */
  periodo: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Informe o período de apuração.'),
  cnpj: z.string().trim().refine(isValidCnpj, 'Confira o CNPJ.'),
  principal: z
    .number()
    .positive()
    .max(Number.MAX_SAFE_INTEGER / 100),
})

export const calcularDarfSchema = contaSchema.extend({ darf: darfSchema })

export const confirmarPagamentoSchema = contaSchema.extend({
  id: identificadorSchema,
  origem: z.discriminatedUnion('tipo', [
    z.object({ tipo: z.literal('codigo'), codigo: z.string().trim().min(1).max(80) }),
    z.object({ tipo: z.literal('darf'), darf: darfSchema }),
  ]),
  /** Dia do pagamento: hoje, ou uma data futura até o vencimento quando `agendada`. */
  data: dataLancamentoSchema,
  agendada: z.boolean(),
})

export type DocumentoPagamento = z.infer<typeof documentoPagamentoSchema>
export type DadosDarf = z.infer<typeof darfSchema>
export type EntradaPagamento = z.infer<typeof confirmarPagamentoSchema>
export const resultadoPagamentoSchema = resultadoTransferenciaSchema
export type ResultadoPagamento = z.infer<typeof resultadoPagamentoSchema>

export interface PagamentosServico {
  /** GET /contas/{conta}/pagamentos/codigo?codigo= */
  consultarCodigo(entrada: z.infer<typeof consultarCodigoSchema>): Promise<DocumentoPagamento>
  /** GET /contas/{conta}/pagamentos/exemplos?tipo= */
  exemplos(
    entrada: z.infer<typeof exemplosPagamentoSchema>,
  ): Promise<{ rotulo: string; codigo: string }[]>
  /** POST /contas/{conta}/pagamentos/darf/calculo */
  calcularDarf(entrada: z.infer<typeof calcularDarfSchema>): Promise<DocumentoPagamento>
  /** POST /contas/{conta}/pagamentos */
  confirmar(entrada: EntradaPagamento): Promise<ResultadoPagamento>
}
