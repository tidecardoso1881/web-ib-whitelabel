import { z } from 'zod'
import {
  cedenteSchema,
  dadosCadastroPagadorSchema,
  nomeGrupoPagadoresSchema,
  novoPagadorSchema,
  pagadorSchema,
  statusBoletoSchema,
} from './cobranca.ts'
import { identificadorSchema, paginaSchema, textoSchema } from './comum.ts'
import { centavosPositivosSchema, centavosSchema, chaveIdempotenciaSchema } from './core-comum.ts'
import { inteiroConsultaSchema } from './core-contas.ts'
import type { RotaCore } from './core-fundacao.ts'

// Contrato da cobrança do core, onda 1 (item COB-K1 do mapa
// `gestao-projeto/arquitetura/core-mapa-aderencia-cobranca.md`; SDD-07 4.2, 4.4, 4.5 e 7; ajuste
// T-C2). Entram cedente, pagador, grupo, emissão, boleto do Core com `situacao` própria, página,
// resumo e as 13 rotas da onda 1. Instruções, envio, simulação, links e pendências são das
// ondas 2 e 3 (COB-K2 e COB-K3) e não estão aqui.
//
// Regras desta fase (T-C2): o ator é o Master vinculado à conta (A-1), sem `X-Sessao`; sem
// confirmação por senha ou token até a T-S1 (A-2); a migração da base é a `0010_cobranca_base`
// (registro de 23/12, A-3). Conta de outro Master, em abertura ou de outro parceiro dá
// `404 conta_inexistente`, sempre igual. Parceiro sem o produto `cobranca`: `403
// produto_indisponivel`. Os contratos do IB (`cobranca.ts`, `statusBoletoSchema`) não mudam: o
// Core só os importa; a tradução para o portal é do BFF (etapa CB4).
// Dinheiro: inteiros em centavos (R-01), campos com o sufixo `Centavos`.
// A API do core só tem GET e POST (`RotaCore`): o `PUT` e o `PATCH` do SDD viram POST com o
// verbo no fim do caminho (`.../atualizacao`, `.../situacao`), como `.../cancelamento` da TEF.

/** Número da migração da base da cobrança (registro do orquestrador, 23/12/2026). */
export const migracaoBaseCobranca = '0010_cobranca_base'

// ---------- Encargos e valor ----------
export const pontosBaseSchema = z.int().nonnegative()
/**
 * Encargos do boleto em pontos-base (1 pb = 0,01%). A regra de `descontoAte` (obrigatória com
 * desconto, e não depois do vencimento) é do servidor: dá `422 desconto_invalido` (CB-08). Com
 * `descontoPb = 0`, `descontoAte` é ignorada.
 */
export const encargosCoreSchema = z.strictObject({
  jurosPbMes: pontosBaseSchema.max(100), // 0 a 1% ao mês (RC-16)
  multaPb: pontosBaseSchema.max(200), // 0 a 2% (RC-17)
  descontoPb: pontosBaseSchema.max(9900), // 0 a 99% (RC-18)
  descontoAte: z.iso.date().optional(),
})

/** R$ 1,00 a R$ 99.999.999,99 (RC-06). */
export const valorBoletoCentavosSchema = z.int().min(100).max(9_999_999_999)

// ---------- Cedente ----------
/** Cedente completo: o que a retaguarda cria e lê. O IB vê só `cedenteSchema` (id e nome). */
export const cedenteCoreSchema = cedenteSchema.extend({
  conta: identificadorSchema,
  codigoCedente: z.string(),
  situacao: z.enum(['ativo', 'inativo']),
})
export const novoCedenteCoreSchema = z.strictObject({
  nome: textoSchema,
  /** Só dígitos: CPF (11) ou CNPJ (14). */
  documento: z.string().regex(/^(?:\d{11}|\d{14})$/),
  codigoCedente: z.string().regex(/^\d{1,8}$/),
  motivo: textoSchema,
})
export const situacaoCedenteCoreSchema = z.strictObject({ situacao: z.enum(['ativo', 'inativo']) })

// ---------- Pagador e grupo ----------
/** `PUT` do SDD: grava uma nova versão do pagador. `grupo` ausente deixa o grupo como está. */
export const salvarPagadorCoreSchema = z.strictObject({
  dados: dadosCadastroPagadorSchema,
  grupo: nomeGrupoPagadoresSchema.optional(),
})
/** Consulta de `cobranca.pagadores.listar`: até 100; `busca` casa nome ou documento. */
export const filtrosPagadoresCoreSchema = z.strictObject({
  busca: z.string().trim().min(1).max(100).optional(),
  grupo: nomeGrupoPagadoresSchema.optional(),
})
export const novoGrupoCoreSchema = z.strictObject({ nome: nomeGrupoPagadoresSchema })
export const pagadoresDoGrupoCoreSchema = z.strictObject({
  ids: z.array(identificadorSchema).min(1).max(100),
})

// ---------- Emissão ----------
export const tipoBoletoCoreSchema = z.enum(['simples', 'parcelado', 'recorrente'])

export const dadosEmissaoCoreSchema = z.strictObject({
  cedenteId: identificadorSchema,
  valorCentavos: valorBoletoCentavosSchema,
  /** Não anterior a hoje (CB-07). Dia não útil é aceito, sem encargo (CB-06, D14). */
  vencimento: z.iso.date(),
  descricao: z.string().trim().min(1).max(180),
  encargos: encargosCoreSchema,
})

/**
 * Pedido de `cobranca.boletos.emitir`, tudo ou nada (CB-11). A chave de idempotência vem no
 * cabeçalho `Idempotency-Key`; `solicitacaoId`, se vier, tem de ser igual a ela.
 */
export const emitirBoletosCoreSchema = z.strictObject({
  solicitacaoId: chaveIdempotenciaSchema.optional(),
  tipo: tipoBoletoCoreSchema,
  pagador: z.discriminatedUnion('tipo', [
    z.strictObject({ tipo: z.literal('cadastrado'), id: identificadorSchema }),
    z.strictObject({ tipo: z.literal('novo'), dados: novoPagadorSchema, salvar: z.boolean() }),
  ]),
  boletos: z.array(dadosEmissaoCoreSchema).min(1).max(120),
})

// ---------- Boleto ----------
/** Situação do boleto no Core. O `status` do portal é derivado dela (CB-24). */
export const situacaoBoletoCoreSchema = z.enum([
  'em_registro',
  'recusado',
  'aberto',
  'pago',
  'cancelado',
])
const instanteSchema = z.iso.datetime({ offset: true })

export const boletoCoreV1Schema = z.object({
  id: identificadorSchema,
  conta: identificadorSchema,
  nossoNumero: z.string().regex(/^\d{10}$/),
  cedente: cedenteSchema,
  pagador: pagadorSchema.omit({ id: true }).extend({ id: identificadorSchema.optional() }),
  tipo: tipoBoletoCoreSchema,
  parcela: z.object({ numero: z.int().positive(), total: z.int().positive() }).optional(),
  serieId: identificadorSchema.optional(),
  valorOriginalCentavos: valorBoletoCentavosSchema,
  /** Valor da versão vigente (depois de abatimento). */
  valorCentavos: valorBoletoCentavosSchema,
  /** A pagar hoje, com encargos (CB-40). */
  valorAtualCentavos: centavosPositivosSchema,
  valorPagoCentavos: centavosPositivosSchema.optional(),
  vencimento: z.iso.date(),
  descricao: textoSchema,
  encargos: encargosCoreSchema,
  situacao: situacaoBoletoCoreSchema,
  /** Derivado no Core, na data contábil de hoje (CB-24). */
  status: statusBoletoSchema.or(z.enum(['em-registro', 'recusado'])),
  protestado: z.boolean(),
  negativado: z.boolean(),
  negociado: z.boolean(),
  /** Só quando recusado: texto seguro para o cliente (CB-17). */
  motivoRecusa: z.string().optional(),
  aprovacaoPendente: identificadorSchema.optional(),
  emitidoEm: instanteSchema,
  pagoEm: instanteSchema.optional(),
  linhaDigitavel: z.string().regex(/^\d{47}$/),
  codigoBarras: z.string().regex(/^\d{44}$/),
  /** Só no detalhe (`cobranca.boletos.obter`). */
  historico: z.array(z.object({ descricao: textoSchema, data: instanteSchema })).optional(),
})

const statusFiltroCoreSchema = statusBoletoSchema.or(z.literal('recorrencias'))
/**
 * Filtros da lista (a query chega como texto). `recorrencias` é `tipo = recorrente` (CB-25).
 * `de` e `ate` valem sobre o vencimento. `pagina` padrão 1; `tamanho` padrão 20, máximo 100.
 */
export const filtrosBoletosCoreSchema = z
  .strictObject({
    status: statusFiltroCoreSchema.optional(),
    busca: z.string().trim().min(1).max(100).optional(),
    cedenteId: identificadorSchema.optional(),
    de: z.iso.date().optional(),
    ate: z.iso.date().optional(),
    pagina: inteiroConsultaSchema.pipe(z.int().positive()).optional(),
    tamanho: inteiroConsultaSchema.pipe(z.int().positive().max(100)).optional(),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate, { path: ['ate'] })
  .describe('Quando as duas datas vêm, `de` não pode ser depois de `ate`.')

/** Contagens da mesma consulta da lista (CB-25). */
export const paginaBoletosCoreSchema = paginaSchema(boletoCoreV1Schema).extend({
  contagens: z.partialRecord(
    statusBoletoSchema.or(z.enum(['todos', 'recorrencias', 'em-registro', 'recusado'])),
    z.int().nonnegative(),
  ),
})

// ---------- Resumo ----------
export const periodoResumoCoreSchema = z.enum(['7', '15', '30', 'total'])
/** Consulta de `cobranca.resumo` (a query chega como texto). */
export const filtrosResumoCoreSchema = z.strictObject({
  periodo: periodoResumoCoreSchema,
  cedenteId: identificadorSchema.optional(),
})
const totalCoreSchema = z.object({
  quantidade: z.int().nonnegative(),
  valorCentavos: centavosSchema.nonnegative(),
})
/** `resumoSchema` do IB com todo valor em centavos inteiros. */
export const resumoCarteiraCoreSchema = z.object({
  aVencer: totalCoreSchema,
  vencidos: totalCoreSchema,
  pagos: totalCoreSchema,
  recebidosPorDia: z.array(
    z.object({ dia: z.iso.date(), valorCentavos: centavosSchema.nonnegative() }),
  ),
  proximosVencimentos: z.array(boletoCoreV1Schema),
  pagadoresEmAtraso: z.array(
    z.object({
      id: identificadorSchema,
      nome: textoSchema,
      grupo: textoSchema,
      valorCentavos: centavosSchema.nonnegative(),
      boletoId: identificadorSchema,
    }),
  ),
  gruposEmAtraso: z.array(
    z.object({ grupo: textoSchema, valorCentavos: centavosSchema.nonnegative() }),
  ),
})

// ---------- Caminhos ----------
export const contaCobrancaCaminhoCoreSchema = z.strictObject({ conta: identificadorSchema })
export const pagadorCaminhoCoreSchema = z.strictObject({
  conta: identificadorSchema,
  id: identificadorSchema,
})
export const grupoCaminhoCoreSchema = z.strictObject({
  conta: identificadorSchema,
  grupo: nomeGrupoPagadoresSchema,
})
export const boletoCobrancaCaminhoCoreSchema = z.strictObject({
  conta: identificadorSchema,
  id: identificadorSchema,
})
export const cedenteCaminhoCoreSchema = z.strictObject({
  conta: identificadorSchema,
  id: identificadorSchema,
})

// ---------- Rotas da onda 1 ----------
const errosEscrita = ['entrada_invalida', 'idempotencia_ausente', 'nao_autenticado'] as const
const errosConta = ['conta_inexistente', 'parceiro_indisponivel', 'produto_indisponivel'] as const
const errosLeitura = ['entrada_invalida', 'nao_autenticado', ...errosConta] as const

/**
 * Rotas da cobrança, onda 1 (SDD-07 4.2 e 4.4), registradas em `rotasCoreV1` por
 * `...rotasCobranca`. Até o COB-BASE e as frentes C, D e E, o servidor só as reconhece e
 * responde `404 nao_encontrado`, sem tocar saldo, estado nem trilha (COB-K1 não tem efeito).
 */
export const rotasCobranca = [
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/cobranca/cedentes',
    id: 'cobranca.cedentes',
    resumo: 'Cedentes ativos da conta, para a emissão.',
    caminhoParametros: contaCobrancaCaminhoCoreSchema,
    resposta: z.array(cedenteSchema),
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [...errosLeitura],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/cobranca/pagadores',
    id: 'cobranca.pagadores.listar',
    resumo: 'Pagadores da conta (até 100); com `busca`, por nome ou documento.',
    caminhoParametros: contaCobrancaCaminhoCoreSchema,
    consulta: filtrosPagadoresCoreSchema,
    resposta: z.array(pagadorSchema),
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [...errosLeitura],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/cobranca/pagadores',
    id: 'cobranca.pagadores.criar',
    resumo: 'Cadastra um pagador, opcionalmente num grupo.',
    caminhoParametros: contaCobrancaCaminhoCoreSchema,
    pedido: salvarPagadorCoreSchema,
    resposta: pagadorSchema,
    status: 201,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [...errosEscrita, ...errosConta, 'grupo_inexistente', 'chave_em_uso', 'tente_novamente'],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/cobranca/pagadores/{id}/atualizacao',
    id: 'cobranca.pagadores.atualizar',
    resumo: 'Atualiza um pagador: grava uma nova versão dos dados.',
    caminhoParametros: pagadorCaminhoCoreSchema,
    pedido: salvarPagadorCoreSchema,
    resposta: pagadorSchema,
    status: 200,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      ...errosConta,
      'pagador_inexistente',
      'grupo_inexistente',
      'chave_em_uso',
      'tente_novamente',
    ],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/cobranca/grupos-de-pagadores',
    id: 'cobranca.grupos.listar',
    resumo: 'Nomes dos grupos de pagadores da conta.',
    caminhoParametros: contaCobrancaCaminhoCoreSchema,
    resposta: z.array(nomeGrupoPagadoresSchema),
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [...errosLeitura],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/cobranca/grupos-de-pagadores',
    id: 'cobranca.grupos.criar',
    resumo: 'Cria um grupo de pagadores; devolve o nome.',
    caminhoParametros: contaCobrancaCaminhoCoreSchema,
    pedido: novoGrupoCoreSchema,
    resposta: nomeGrupoPagadoresSchema,
    status: 201,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [...errosEscrita, ...errosConta, 'grupo_existente', 'chave_em_uso', 'tente_novamente'],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/cobranca/grupos-de-pagadores/{grupo}/pagadores',
    id: 'cobranca.grupos.adicionar',
    resumo: 'Põe pagadores num grupo (o `PUT` do SDD); devolve os pagadores alterados.',
    caminhoParametros: grupoCaminhoCoreSchema,
    pedido: pagadoresDoGrupoCoreSchema,
    resposta: z.array(pagadorSchema),
    status: 200,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      ...errosConta,
      'grupo_inexistente',
      'pagador_inexistente',
      'chave_em_uso',
      'tente_novamente',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/cobranca/boletos',
    id: 'cobranca.boletos.emitir',
    resumo: 'Emite um ou mais boletos (até 120), tudo ou nada. Sem confirmação até a T-S1.',
    caminhoParametros: contaCobrancaCaminhoCoreSchema,
    pedido: emitirBoletosCoreSchema,
    resposta: z.array(boletoCoreV1Schema),
    status: 201,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      ...errosConta,
      'cedente_inexistente',
      'pagador_inexistente',
      'chave_em_uso',
      'vencimento_invalido',
      'desconto_invalido',
      'valor_acima_do_limite',
      'cedente_inativo',
      'serie_invalida',
      'nosso_numero_esgotado',
      'conta_indisponivel',
      'tente_novamente',
    ],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/cobranca/boletos',
    id: 'cobranca.boletos.listar',
    resumo: 'Carteira de boletos da conta, filtrada e paginada, com contagens.',
    caminhoParametros: contaCobrancaCaminhoCoreSchema,
    consulta: filtrosBoletosCoreSchema,
    resposta: paginaBoletosCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [...errosLeitura],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/cobranca/boletos/{id}',
    id: 'cobranca.boletos.obter',
    resumo: 'Um boleto da conta, com o histórico.',
    caminhoParametros: boletoCobrancaCaminhoCoreSchema,
    resposta: boletoCoreV1Schema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [...errosLeitura, 'boleto_inexistente'],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/cobranca/resumo',
    id: 'cobranca.resumo',
    resumo: 'Resumo da carteira no período, em centavos.',
    caminhoParametros: contaCobrancaCaminhoCoreSchema,
    consulta: filtrosResumoCoreSchema,
    resposta: resumoCarteiraCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [...errosLeitura],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/admin/contas/{conta}/cedentes',
    id: 'admin.cobranca.cedentes.criar',
    resumo: 'Cria um cedente na conta, pela retaguarda.',
    caminhoParametros: contaCobrancaCaminhoCoreSchema,
    pedido: novoCedenteCoreSchema,
    resposta: cedenteCoreSchema,
    status: 201,
    escrita: true,
    admin: true,
    parceiro: true,
    erros: [
      ...errosEscrita,
      'conta_inexistente',
      'parceiro_indisponivel',
      'codigo_cedente_em_uso',
      'chave_em_uso',
      'tente_novamente',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/admin/contas/{conta}/cedentes/{id}/situacao',
    id: 'admin.cobranca.cedentes.situacao',
    resumo: 'Ativa ou inativa um cedente (o `PATCH` do SDD), pela retaguarda.',
    caminhoParametros: cedenteCaminhoCoreSchema,
    pedido: situacaoCedenteCoreSchema,
    resposta: cedenteCoreSchema,
    status: 200,
    escrita: true,
    admin: true,
    parceiro: true,
    erros: [
      ...errosEscrita,
      'conta_inexistente',
      'parceiro_indisponivel',
      'cedente_inexistente',
      'chave_em_uso',
      'tente_novamente',
    ],
  },
] as const satisfies readonly RotaCore[]

export type CedenteCore = z.infer<typeof cedenteCoreSchema>
export type NovoCedenteCore = z.infer<typeof novoCedenteCoreSchema>
export type EncargosCore = z.infer<typeof encargosCoreSchema>
export type DadosEmissaoCore = z.infer<typeof dadosEmissaoCoreSchema>
export type EmitirBoletosCore = z.infer<typeof emitirBoletosCoreSchema>
export type SituacaoBoletoCore = z.infer<typeof situacaoBoletoCoreSchema>
export type BoletoCoreV1 = z.infer<typeof boletoCoreV1Schema>
export type PaginaBoletosCore = z.infer<typeof paginaBoletosCoreSchema>
export type ResumoCarteiraCore = z.infer<typeof resumoCarteiraCoreSchema>
export type SalvarPagadorCore = z.infer<typeof salvarPagadorCoreSchema>
