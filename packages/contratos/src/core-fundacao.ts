import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'
import { boletoCoreSchema } from './core-boletos.ts'
import { centavosPositivosSchema, type CodigoErroCore } from './core-comum.ts'
import {
  ajusteCoreSchema,
  comprovanteCoreSchema,
  consultaSaldoCoreSchema,
  contaCoreSchema,
  filtrosExtratoCoreSchema,
  lancamentoCoreSchema,
  lancamentoExtratoCoreSchema,
  operacaoCoreSchema,
  paginaExtratoCoreSchema,
  periodoCoreSchema,
  saldoCoreSchema,
  transferenciaCoreSchema,
} from './core-contas.ts'
import { rotasCobranca } from './core-cobranca.ts'
import { rotasJornadaEmpresa } from './core-empresa.ts'
import { rotasPix } from './core-pix.ts'
import {
  consultarTitularCoreSchema,
  executarAgendadosCoreSchema,
  filtrosTransferenciasCoreSchema,
  novaTransferenciaCoreSchema,
  paginaTransferenciasCoreSchema,
  resultadoExecucaoAgendadosCoreSchema,
  resultadoTransferenciaCoreSchema,
  titularCoreSchema,
  transferenciaCaminhoCoreSchema,
  transferenciaDetalheCoreSchema,
} from './core-transferencias.ts'

// Contratos da fundação do core (SDD-00, 4.3) e registro das rotas da v1 (4.2).
export * from './core-cobranca.ts'
export * from './core-comum.ts'
export * from './core-empresa.ts'
export * from './core-pix.ts'
export * from './core-transferencias.ts'
export {
  consultaSaldoCoreSchema,
  filtrosExtratoCoreSchema,
  lancamentoExtratoCoreSchema,
  operacaoCoreSchema,
  paginaExtratoCoreSchema,
  saldoCoreSchema,
  tiposOperacaoCore,
  type ConsultaExtratoCore,
  type ConsultaSaldoCore,
  type FiltrosExtratoCore,
  type LancamentoExtratoCore,
  type OperacaoCore,
  type PaginaExtratoCore,
  type SaldoCore,
  type TipoOperacaoCore,
} from './core-contas.ts'

/** Estorno de uma operação inteira (R-05, R-10). Só a retaguarda estorna na v1. */
export const estornoCoreSchema = z.strictObject({
  operacao: identificadorSchema,
  motivo: textoSchema,
})

export const canaisParceiro = ['web', 'app'] as const
export const produtosParceiro = [
  'extrato',
  'transferencias',
  'pix',
  'cobranca',
  'cartoes',
  'credito',
] as const

/** Configuração do parceiro (seção 8). Marca, cores e textos ficam no CMS, não aqui. */
export const configuracaoParceiroSchema = z.strictObject({
  fuso: z.literal('America/Sao_Paulo'), // único valor aceito na v1 (D-06)
  banco: z.strictObject({
    codigo: z.string().regex(/^\d{3}$/),
    agenciaPadrao: identificadorSchema,
  }),
  canais: z.array(z.enum(canaisParceiro)).min(1),
  produtos: z.array(z.enum(produtosParceiro)),
  limites: z.strictObject({ valorMaximoOperacaoCentavos: centavosPositivosSchema }),
  /** Cobrança (SDD-07 4.7, COB-K1). Configuração antiga, sem o bloco, continua válida. */
  cobranca: z
    .strictObject({
      diasParaProtesto: z.int().min(1).max(60).default(5), // RC-24
      baseJurosDias: z.literal(30).default(30), // RC-16
      valorMaximoBoletoCentavos: z.int().min(100).max(9_999_999_999).optional(),
      hostLinks: z.string().optional(), // D7-13
    })
    .prefault({}),
  /**
   * Pix (SDD-05 3.16, PX-K0). Opcional, para não invalidar as versões já gravadas; o PX-K1
   * acrescenta `spi`, `devolucao` e o resto. O valor do `ispb` de cada parceiro é a pergunta Pix 7
   * (aberta): aqui só o formato. Os padrões de `posse` são os do SDD-05 (D5-04); a pergunta Pix 12
   * (aberta) pode mudá-los sem mudar o formato.
   */
  pix: z
    .strictObject({
      ispb: z.string().regex(/^\d{8}$/),
      nomeInstituicao: textoSchema.optional(), // padrão no servidor: o nome do parceiro
      maxChavesPorConta: z.int().positive().default(20), // RN-PIX-12 (verificar)
      chaves: z
        .strictObject({
          horario: z
            .strictObject({
              inicio: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
              fim: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
            })
            .refine(({ inicio, fim }) => inicio < fim)
            .describe(
              'Horário de Brasília dos pedidos de chave; `inicio` antes de `fim` (RN-PIX-18).',
            )
            .default({ inicio: '08:00', fim: '20:00' }),
        })
        .prefault({}),
      posse: z
        .strictObject({
          validadeMinutos: z.int().positive().default(10),
          tentativas: z.int().positive().default(3),
        })
        .prefault({}),
      consultas: z
        .strictObject({
          porMinuto: z.int().positive().default(30),
          porDia: z.int().positive().default(500),
        })
        .prefault({}),
      consultaValidadeMinutos: z.int().positive().default(15),
    })
    .optional(),
})
/** Nova versão da configuração, com trava otimista em `versaoAtual` (6.3). */
export const novaConfiguracaoParceiroSchema = z.strictObject({
  versaoAtual: z.int().nonnegative(),
  dados: configuracaoParceiroSchema,
  motivo: textoSchema,
})
export const configuracaoParceiroVersaoSchema = z.object({
  parceiro: identificadorSchema,
  versao: z.int().positive(),
  dados: configuracaoParceiroSchema,
  criadoEm: z.iso.datetime({ offset: true }),
  criadoPor: identificadorSchema,
})

// Pedidos e respostas pequenos das rotas da tabela 4.2.
export const corpoVazioCoreSchema = z.strictObject({})
export const contaCaminhoCoreSchema = z.strictObject({ conta: identificadorSchema })
export const lancamentoCaminhoCoreSchema = z.strictObject({
  conta: identificadorSchema,
  lancamento: identificadorSchema,
})
export const boletoCaminhoCoreSchema = z.strictObject({ id: identificadorSchema })
export const parceiroCaminhoCoreSchema = z.strictObject({ parceiro: identificadorSchema })
export const filtroBoletosCoreSchema = z.strictObject({
  status: boletoCoreSchema.shape.status.optional(),
})
export const sementeCoreSchema = z.object({ restaurada: z.literal(true) })
export const saudeCoreSchema = z.object({
  ok: z.literal(true),
  banco: z.literal('ok'),
  /** Commit publicado (7 primeiros caracteres), ou `null` se a hospedagem não informa. */
  commit: z
    .string()
    .regex(/^[0-9a-f]{7}$/)
    .nullable(),
})
export const documentoOpenApiSchema = z
  .looseObject({ openapi: z.string(), info: z.object({}).loose(), paths: z.object({}).loose() })
  .describe('Documento OpenAPI 3.1 do core, gerado a partir de rotasCoreV1.')

/** Cabeçalhos de entrada da v1 (4.1). */
export const cabecalhosCore = {
  autorizacao: 'Authorization',
  parceiro: 'X-Parceiro',
  ator: 'X-Ator',
  motivo: 'X-Motivo',
  canal: 'X-Canal',
  requisicao: 'X-Requisicao',
  ipOrigem: 'X-Ip-Origem',
  idempotencia: 'Idempotency-Key',
} as const
/** Cabeçalhos de saída da v1 (4.1). */
export const cabecalhosRespostaCore = {
  requisicao: 'X-Requisicao',
  repeticao: 'Idempotent-Replayed',
  tenteDepois: 'Retry-After',
} as const

export const atorCoreSchema = z
  .string()
  .max(160)
  .regex(/^(?:vinculo|operador):[A-Za-z0-9_.:-]+$/)
export const canalCoreSchema = z.enum(canaisParceiro)

export type RotaCore = {
  /** Método HTTP. Escrita é sempre POST na v1. */
  metodo: 'GET' | 'POST'
  /** Caminho no formato OpenAPI, com parâmetros entre chaves. */
  caminho: `/core/v1/${string}`
  /** Identificador estável (operationId). */
  id: string
  resumo: string
  caminhoParametros?: z.ZodObject
  consulta?: z.ZodObject
  pedido?: z.ZodType
  resposta: z.ZodType
  status: 200 | 201
  /** Escrita exige `Idempotency-Key` e `X-Ator` (R-14). */
  escrita: boolean
  /** Rota da retaguarda: só com o token da retaguarda (R-21). */
  admin: boolean
  /** Exige `X-Parceiro`. Só o documento OpenAPI dispensa. */
  parceiro: boolean
  /** A chave de idempotência pode vir no corpo em vez do cabeçalho. */
  chaveNoCorpo?: boolean
  /** Só existe com CORE_AMBIENTE=demo (R-23). */
  somenteDemo?: boolean
  /** Erros que a rota pode devolver. `erro_interno` vale para todas e não é listado. */
  erros: readonly CodigoErroCore[]
}

const errosEscrita = ['entrada_invalida', 'idempotencia_ausente', 'nao_autenticado'] as const

/** Registro das rotas da v1: fonte única para o servidor do core e para o OpenAPI (4.4). */
export const rotasCoreV1 = [
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}',
    id: 'contas.obter',
    resumo: 'Dados e saldo de uma conta.',
    caminhoParametros: contaCaminhoCoreSchema,
    resposta: contaCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: ['nao_autenticado', 'conta_inexistente', 'parceiro_indisponivel'],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/lancamentos',
    id: 'contas.lancamentos',
    resumo: 'Lançamentos de uma conta no período.',
    caminhoParametros: contaCaminhoCoreSchema,
    consulta: periodoCoreSchema,
    resposta: lancamentoCoreSchema.array(),
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: ['entrada_invalida', 'nao_autenticado', 'conta_inexistente', 'parceiro_indisponivel'],
  },
  // Sprint 1 de Contas (item C-0): conta em abertura, sem vínculo do Master ou de outro
  // parceiro dá `404 conta_inexistente`, sempre igual (P-4, B-1).
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/saldo',
    id: 'contas.saldo',
    resumo: 'Saldo contábil, bloqueado e disponível da conta, agora ou no fim de um dia.',
    caminhoParametros: contaCaminhoCoreSchema,
    consulta: consultaSaldoCoreSchema,
    resposta: saldoCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: ['entrada_invalida', 'nao_autenticado', 'conta_inexistente', 'parceiro_indisponivel'],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/extrato',
    id: 'contas.extrato',
    resumo: 'Extrato da conta, filtrado, paginado e com totais.',
    caminhoParametros: contaCaminhoCoreSchema,
    consulta: filtrosExtratoCoreSchema,
    resposta: paginaExtratoCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: ['entrada_invalida', 'nao_autenticado', 'conta_inexistente', 'parceiro_indisponivel'],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/lancamentos/{lancamento}',
    id: 'contas.lancamento',
    resumo: 'Um lançamento da conta.',
    caminhoParametros: lancamentoCaminhoCoreSchema,
    resposta: lancamentoExtratoCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [
      'entrada_invalida',
      'nao_autenticado',
      'conta_inexistente',
      'lancamento_inexistente',
      'parceiro_indisponivel',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/transferencias',
    id: 'transferencias.criar',
    resumo: 'Transferência entre contas do mesmo parceiro.',
    pedido: transferenciaCoreSchema,
    resposta: comprovanteCoreSchema,
    status: 201,
    escrita: true,
    admin: false,
    parceiro: true,
    chaveNoCorpo: true,
    erros: [
      ...errosEscrita,
      'produto_indisponivel',
      'conta_inexistente',
      'parceiro_indisponivel',
      'chave_em_uso',
      'saldo_insuficiente',
      'saldo_invalido',
      'valor_acima_do_limite',
      'conta_indisponivel',
      'tente_novamente',
    ],
  },
  // Transferência interna (TEF), item T-0a do mapa core-mapa-aderencia-transferencias.md (SDD-04
  // 4.2 e 4.3). O ator é `X-Ator: vinculo:<pessoa>` (TP-3). Conta que não é do parceiro, em
  // abertura ou sem o vínculo do Master dá `404 conta_inexistente`, sempre igual (B-1, P-4).
  // `titular` vem antes de `{id}` para a rota fixa não cair no parâmetro.
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/transferencias',
    id: 'contas.transferencias.criar',
    resumo:
      'TEF da conta do caminho para outra conta do mesmo parceiro: imediata, agendada ou em aprovação.',
    caminhoParametros: contaCaminhoCoreSchema,
    pedido: novaTransferenciaCoreSchema,
    resposta: resultadoTransferenciaCoreSchema,
    status: 201,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      'produto_indisponivel',
      'conta_inexistente',
      'parceiro_indisponivel',
      'destino_inexistente',
      'chave_em_uso',
      'saldo_insuficiente',
      'saldo_invalido',
      'valor_acima_do_limite',
      'destino_invalido',
      'conta_indisponivel',
      'tente_novamente',
    ],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/transferencias',
    id: 'contas.transferencias.listar',
    resumo: 'Transferências da conta, filtradas e paginadas, com totais.',
    caminhoParametros: contaCaminhoCoreSchema,
    consulta: filtrosTransferenciasCoreSchema,
    resposta: paginaTransferenciasCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: ['entrada_invalida', 'nao_autenticado', 'conta_inexistente', 'parceiro_indisponivel'],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/transferencias/titular',
    id: 'contas.transferencias.titular',
    resumo:
      'Titular de uma conta do mesmo parceiro, com o documento mascarado. Limite de consultas.',
    caminhoParametros: contaCaminhoCoreSchema,
    consulta: consultarTitularCoreSchema,
    resposta: titularCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [
      'entrada_invalida',
      'nao_autenticado',
      'conta_inexistente',
      'parceiro_indisponivel',
      'destino_inexistente',
      'destino_invalido',
      'muitas_consultas',
    ],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/contas/{conta}/transferencias/{id}',
    id: 'contas.transferencias.obter',
    resumo: 'Uma transferência da conta, com eventos e, se efetivada, a operação.',
    caminhoParametros: transferenciaCaminhoCoreSchema,
    resposta: transferenciaDetalheCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: [
      'entrada_invalida',
      'nao_autenticado',
      'conta_inexistente',
      'transferencia_inexistente',
      'parceiro_indisponivel',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/contas/{conta}/transferencias/{id}/cancelamento',
    id: 'contas.transferencias.cancelar',
    resumo: 'Cancela uma transferência agendada.',
    caminhoParametros: transferenciaCaminhoCoreSchema,
    pedido: corpoVazioCoreSchema,
    resposta: transferenciaDetalheCoreSchema,
    status: 200,
    escrita: true,
    admin: false,
    parceiro: true,
    erros: [
      ...errosEscrita,
      'conta_inexistente',
      'transferencia_inexistente',
      'parceiro_indisponivel',
      'chave_em_uso',
      'nao_cancelavel',
      'tente_novamente',
    ],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/admin/contas/{conta}/transferencias',
    id: 'admin.contas.transferencias.listar',
    resumo:
      'Transferências de uma conta, para a retaguarda. Sem `X-Motivo` dá `400 entrada_invalida`.',
    caminhoParametros: contaCaminhoCoreSchema,
    consulta: filtrosTransferenciasCoreSchema,
    resposta: paginaTransferenciasCoreSchema,
    status: 200,
    escrita: false,
    admin: true,
    parceiro: true,
    erros: ['entrada_invalida', 'nao_autenticado', 'conta_inexistente', 'parceiro_indisponivel'],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/admin/agendados/executar',
    id: 'admin.agendados.executar',
    resumo: 'Executa as transferências agendadas de uma data e tentativa. Só fora de produção.',
    pedido: executarAgendadosCoreSchema,
    resposta: resultadoExecucaoAgendadosCoreSchema,
    status: 200,
    escrita: true,
    admin: true,
    parceiro: true,
    somenteDemo: true,
    erros: [...errosEscrita, 'nao_encontrado', 'chave_em_uso', 'tente_novamente'],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/estornos',
    id: 'estornos.criar',
    resumo: 'Estorno de uma operação. Na v1, só com o token da retaguarda.',
    pedido: estornoCoreSchema,
    resposta: operacaoCoreSchema,
    status: 201,
    escrita: true,
    admin: true,
    parceiro: true,
    erros: [
      ...errosEscrita,
      'operacao_inexistente',
      'chave_em_uso',
      'ja_estornada',
      'saldo_insuficiente',
      'estorno_invalido',
      'tente_novamente',
    ],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/admin/contas',
    id: 'admin.contas.listar',
    resumo: 'Todas as contas do parceiro, para a retaguarda.',
    resposta: contaCoreSchema.array(),
    status: 200,
    escrita: false,
    admin: true,
    parceiro: true,
    erros: ['nao_autenticado'],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/admin/ajustes',
    id: 'admin.ajustes.criar',
    resumo: 'Ajuste de saldo pela retaguarda.',
    pedido: ajusteCoreSchema,
    resposta: lancamentoCoreSchema,
    status: 201,
    escrita: true,
    admin: true,
    parceiro: true,
    erros: [
      ...errosEscrita,
      'conta_inexistente',
      'chave_em_uso',
      'saldo_insuficiente',
      'saldo_invalido',
      'conta_indisponivel',
      'tente_novamente',
    ],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/admin/boletos',
    id: 'admin.boletos.listar',
    resumo: 'Boletos do parceiro, com filtro opcional por situação.',
    consulta: filtroBoletosCoreSchema,
    resposta: boletoCoreSchema.array(),
    status: 200,
    escrita: false,
    admin: true,
    parceiro: true,
    erros: ['entrada_invalida', 'nao_autenticado'],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/admin/boletos/{id}/compensar',
    id: 'admin.boletos.compensar',
    resumo: 'Simula a compensação de um boleto. Só fora de produção.',
    caminhoParametros: boletoCaminhoCoreSchema,
    pedido: corpoVazioCoreSchema,
    resposta: boletoCoreSchema,
    status: 200,
    escrita: true,
    admin: true,
    parceiro: true,
    somenteDemo: true,
    erros: [
      ...errosEscrita,
      'nao_encontrado',
      'boleto_inexistente',
      'chave_em_uso',
      'boleto_cancelado',
      'tente_novamente',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/admin/estornos',
    id: 'admin.estornos.criar',
    resumo: 'Estorno de uma operação pela retaguarda.',
    pedido: estornoCoreSchema,
    resposta: operacaoCoreSchema,
    status: 201,
    escrita: true,
    admin: true,
    parceiro: true,
    erros: [
      ...errosEscrita,
      'operacao_inexistente',
      'chave_em_uso',
      'ja_estornada',
      'saldo_insuficiente',
      'estorno_invalido',
      'tente_novamente',
    ],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/admin/parceiros/{parceiro}/configuracao',
    id: 'admin.parceiros.configuracao.obter',
    resumo: 'Versão vigente da configuração do parceiro.',
    caminhoParametros: parceiroCaminhoCoreSchema,
    resposta: configuracaoParceiroVersaoSchema,
    status: 200,
    escrita: false,
    admin: true,
    parceiro: true,
    erros: ['nao_autenticado', 'parceiro_indisponivel'],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/admin/parceiros/{parceiro}/configuracao',
    id: 'admin.parceiros.configuracao.criar',
    resumo: 'Grava uma nova versão, já aprovada, da configuração do parceiro.',
    caminhoParametros: parceiroCaminhoCoreSchema,
    pedido: novaConfiguracaoParceiroSchema,
    resposta: configuracaoParceiroVersaoSchema,
    status: 201,
    escrita: true,
    admin: true,
    parceiro: true,
    erros: [
      ...errosEscrita,
      'parceiro_indisponivel',
      'chave_em_uso',
      'conflito_versao',
      'tente_novamente',
    ],
  },
  {
    metodo: 'POST',
    caminho: '/core/v1/admin/semente',
    id: 'admin.semente.restaurar',
    resumo: 'Restaura os dados de demonstração.',
    pedido: corpoVazioCoreSchema,
    resposta: sementeCoreSchema,
    status: 200,
    escrita: true,
    admin: true,
    parceiro: true,
    somenteDemo: true,
    erros: [...errosEscrita, 'nao_encontrado'],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/saude',
    id: 'saude.obter',
    resumo: 'Saúde do core e do banco.',
    resposta: saudeCoreSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: true,
    erros: ['tente_novamente'],
  },
  {
    metodo: 'GET',
    caminho: '/core/v1/openapi.json',
    id: 'openapi.obter',
    resumo: 'Este contrato, em OpenAPI 3.1.',
    resposta: documentoOpenApiSchema,
    status: 200,
    escrita: false,
    admin: false,
    parceiro: false,
    erros: [],
  },
  ...rotasJornadaEmpresa,
  ...rotasCobranca,
  ...rotasPix,
] as const satisfies readonly RotaCore[]

export type IdRotaCore = (typeof rotasCoreV1)[number]['id']

export type EstornoCore = z.infer<typeof estornoCoreSchema>
export type ConfiguracaoParceiro = z.infer<typeof configuracaoParceiroSchema>
export type NovaConfiguracaoParceiro = z.infer<typeof novaConfiguracaoParceiroSchema>
export type ConfiguracaoParceiroVersao = z.infer<typeof configuracaoParceiroVersaoSchema>
export type FiltroBoletosCore = z.infer<typeof filtroBoletosCoreSchema>
export type SaudeCore = z.infer<typeof saudeCoreSchema>
