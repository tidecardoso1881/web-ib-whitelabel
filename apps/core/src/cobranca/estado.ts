import { z } from 'zod'

// Estado da cobrança na implementação em arquivo (`core.json`), campo `cobranca` de `Estado`.
// Espelha as tabelas da migração `0010_cobranca_base` (SDD-07 3.1 a 3.9 e 3.14), com os nomes em
// camelCase e o dinheiro em centavos inteiros. As frentes de cobrança que precisarem de estado novo
// (baixa, instrução, link) guardam o delas em arquivo próprio da frente, nunca aqui.

const texto = z.string()
const instante = z.string() // ISO 8601
const dia = z.string() // AAAA-MM-DD
const centavos = z.int()
const pb = z.int().nonnegative()

export const cedenteArquivoSchema = z.object({
  id: texto,
  parceiro: texto,
  conta: texto,
  nome: texto,
  documento: texto,
  codigoCedente: texto,
  ultimoNossoNumero: z.int().nonnegative().default(0),
  situacao: z.enum(['ativo', 'inativo']),
  criadoPor: texto,
  criadoEm: instante,
})

export const nossoNumeroArquivoSchema = z.object({
  cedente: texto,
  numero: texto,
  parceiro: texto,
  boleto: texto,
  criadoEm: instante,
})

export const pagadorArquivoSchema = z.object({
  id: texto,
  parceiro: texto,
  conta: texto,
  criadoEm: instante,
})

export const pagadorVersaoArquivoSchema = z.object({
  pagador: texto,
  versao: z.int().positive(),
  parceiro: texto,
  conta: texto,
  nome: texto,
  documento: texto,
  email: texto,
  telefone: texto.nullable().default(null),
  cep: texto,
  endereco: texto,
  /** `null` = "Sem grupo". */
  grupo: texto.nullable().default(null),
  ator: texto,
  criadoEm: instante,
})

export const grupoPagadoresArquivoSchema = z.object({
  conta: texto,
  nome: texto,
  parceiro: texto,
  criadoPor: texto,
  criadoEm: instante,
})

export const serieBoletosArquivoSchema = z.object({
  id: texto,
  parceiro: texto,
  conta: texto,
  tipo: z.enum(['parcelado', 'recorrente']),
  total: z.int().min(2).max(120),
  solicitacao: texto,
  criadoEm: instante,
})

export const situacaoBoletoCoreArquivoSchema = z.enum([
  'em_registro',
  'recusado',
  'aberto',
  'pago',
  'cancelado',
])

export const boletoCobrancaArquivoSchema = z.object({
  id: texto,
  parceiro: texto,
  conta: texto,
  cedente: texto,
  tipo: z.enum(['simples', 'parcelado', 'recorrente']),
  serie: texto.nullable().default(null),
  parcelaNumero: z.int().positive().nullable().default(null),
  pagador: texto.nullable().default(null),
  /** Fotografia do pagador na emissão (RC-04, RC-05). */
  pagadorFoto: z.record(z.string(), z.unknown()),
  descricao: texto,
  valorOriginalCentavos: centavos,
  jurosPbMes: pb,
  multaPb: pb,
  descontoPb: pb,
  descontoAte: dia.nullable().default(null),
  situacao: situacaoBoletoCoreArquivoSchema,
  protesto: z.enum(['nenhum', 'protestado']).default('nenhum'),
  negativacao: z.enum(['nenhuma', 'negativado']).default('nenhuma'),
  negociado: z.boolean().default(false),
  versaoRegistro: z.int().positive(),
  link: texto.nullable().default(null),
  emitidoPor: texto,
  sessaoEmissao: texto.nullable().default(null),
  solicitacao: texto,
  dataEmissao: dia,
  emitidoEm: instante,
  pagoEm: instante.nullable().default(null),
  valorPagoCentavos: centavos.nullable().default(null),
  baixaEfetiva: texto.nullable().default(null),
  motivoRecusa: texto.nullable().default(null),
  atualizadoEm: instante,
})

export const boletoRegistroArquivoSchema = z.object({
  boleto: texto,
  versao: z.int().positive(),
  parceiro: texto,
  cedente: texto,
  nossoNumero: texto,
  valorCentavos: centavos,
  vencimento: dia,
  linhaDigitavel: texto,
  codigoBarras: texto,
  motivo: z.enum(['emissao', 'prorrogacao', 'abatimento', 'troca_cedente']),
  instrucao: texto.nullable().default(null),
  criadoEm: instante,
})

export const tiposEventoBoleto = [
  'emitido',
  'registrado',
  'registro_recusado',
  'enviado',
  'vencimento_alterado',
  'abatimento',
  'protestado',
  'negativado',
  'cedente_alterado',
  'cancelado',
  'pago',
  'instrucao_pendente',
  'instrucao_reprovada',
  'instrucao_falhou',
  'pagamento_divergente',
] as const

export const boletoEventoArquivoSchema = z.object({
  seq: z.int().positive(),
  boleto: texto,
  parceiro: texto,
  tipo: z.enum(tiposEventoBoleto),
  descricao: texto,
  dados: z.unknown().default(null),
  /** `vinculo`, `pessoa`, `operador`, `publico` ou `sistema`. */
  atorTipo: z.enum(['vinculo', 'pessoa', 'operador', 'publico', 'sistema']),
  atorId: texto,
  instrucao: texto.nullable().default(null),
  quando: instante,
})

export const registroEnvioArquivoSchema = z.object({
  id: texto,
  parceiro: texto,
  boleto: texto,
  versao: z.int().positive().nullable().default(null),
  pedido: z.enum(['registrar', 'alterar', 'baixar', 'protestar', 'negativar']),
  situacao: z.enum(['pendente', 'aceito', 'recusado', 'erro']),
  tentativas: z.int().nonnegative().default(0),
  proximaTentativaEm: instante,
  codigoResposta: texto.nullable().default(null),
  motivo: texto.nullable().default(null),
  criadoEm: instante,
  respondidoEm: instante.nullable().default(null),
})

export const feriadoArquivoSchema = z.object({
  data: dia,
  nome: texto,
  abrangencia: z.literal('nacional').default('nacional'),
})

/** Campo `cobranca` do estado em arquivo. Arquivo antigo, sem o campo, continua legível. */
export const estadoCobrancaSchema = z.object({
  cedentes: cedenteArquivoSchema.array().default([]),
  nossosNumeros: nossoNumeroArquivoSchema.array().default([]),
  pagadores: pagadorArquivoSchema.array().default([]),
  pagadorVersoes: pagadorVersaoArquivoSchema.array().default([]),
  grupos: grupoPagadoresArquivoSchema.array().default([]),
  series: serieBoletosArquivoSchema.array().default([]),
  boletos: boletoCobrancaArquivoSchema.array().default([]),
  registros: boletoRegistroArquivoSchema.array().default([]),
  eventos: boletoEventoArquivoSchema.array().default([]),
  envios: registroEnvioArquivoSchema.array().default([]),
  /** Na implementação em arquivo o calendário começa vazio; no Postgres vem da migração. */
  feriados: feriadoArquivoSchema.array().default([]),
})

export type EstadoCobranca = z.infer<typeof estadoCobrancaSchema>
export type CedenteArquivo = z.infer<typeof cedenteArquivoSchema>
export type PagadorArquivo = z.infer<typeof pagadorArquivoSchema>
export type PagadorVersaoArquivo = z.infer<typeof pagadorVersaoArquivoSchema>
export type GrupoPagadoresArquivo = z.infer<typeof grupoPagadoresArquivoSchema>
export type BoletoCobrancaArquivo = z.infer<typeof boletoCobrancaArquivoSchema>
export type BoletoRegistroArquivo = z.infer<typeof boletoRegistroArquivoSchema>

export const estadoCobrancaVazio = (): EstadoCobranca => estadoCobrancaSchema.parse({})
