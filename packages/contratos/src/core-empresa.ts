import { z } from 'zod'
import { identificadorSchema } from './comum.ts'
import { motivoCoreSchema } from './core-comum.ts'
import type { RotaCore } from './core-fundacao.ts'

// Jornada PJ do Core (P135, P136): habilitar o parceiro, cadastrar e validar a empresa titular, pedir
// a abertura da conta, aprovar, vincular o Master e liberar. São rotas da retaguarda e entram em
// `rotasCoreV1` (core-fundacao.ts), logo no OpenAPI publicado.
// O Core para antes de decidir o número da conta: aceitar o pedido não cria conta nem lançamento.

const texto = (maximo: number) => z.string().trim().min(1).max(maximo)

export const cnpjSchema = z.string().regex(/^\d{14}$/)

/** Habilitação do parceiro para a jornada PJ (uma por parceiro). */
export const habilitacaoSchema = z.object({
  parceiro: z.string(),
  habilitadoPor: z.string(),
  habilitadoEm: z.string(),
  motivo: z.string(),
})
export type Habilitacao = z.infer<typeof habilitacaoSchema>

export const situacaoValidacaoSchema = z.enum(['pendente', 'validada', 'recusada'])

/** Empresa titular, como o Core a guarda. Cadastro completo = razão social, CNPJ, responsável e endereço. */
export const empresaSchema = z.object({
  id: z.string(),
  parceiro: z.string(),
  cnpj: cnpjSchema,
  razaoSocial: z.string(),
  responsavel: z.string().nullable().default(null),
  endereco: z.string().nullable().default(null),
  validacao: situacaoValidacaoSchema.default('pendente'),
  validadoPor: z.string().nullable().default(null),
  validadoEm: z.string().nullable().default(null),
  validacaoMotivo: z.string().nullable().default(null),
  aberturaAceitaPor: z.string().nullable().default(null),
  aberturaAceitaEm: z.string().nullable().default(null),
  criadoPor: z.string(),
  criadoEm: z.string(),
})
export type Empresa = z.infer<typeof empresaSchema>

export const camposDoCadastro = ['razaoSocial', 'cnpj', 'responsavel', 'endereco'] as const

/** Campos do cadastro que ainda faltam (vazio = cadastro completo). */
export const camposFaltantes = (empresa: Empresa) =>
  camposDoCadastro.filter((campo) => !empresa[campo])

// Entradas (corpo dos pedidos). `strict`: campo desconhecido é 400.
export const habilitarParceiroSchema = z.strictObject({ motivo: motivoCoreSchema })
export const novaEmpresaSchema = z.strictObject({
  cnpj: cnpjSchema,
  razaoSocial: texto(150),
  responsavel: texto(150).optional(),
  endereco: texto(300).optional(),
})
export type NovaEmpresa = z.infer<typeof novaEmpresaSchema>
export const verificacaoEmpresaSchema = z.strictObject({
  resultado: z.enum(['validada', 'recusada']),
  motivo: motivoCoreSchema,
})
export type VerificacaoEmpresa = z.infer<typeof verificacaoEmpresaSchema>
export const aberturaContaSchema = z.strictObject({})

// Abertura da conta PJ (P136, fluxo B): o pedido nasce ao salvar, com ID durável; a conta nasce no Core
// só depois da aprovação, em abertura (`em_abertura`), e só movimenta depois da liberação.
export const situacaoPedidoSchema = z.enum(['solicitado', 'aprovado', 'liberado'])
export type SituacaoPedido = z.infer<typeof situacaoPedidoSchema>

/** Poderes do Master, definidos pelo Core: quem chama não os escolhe. Master "pode tudo" (RN-29). */
export const PODERES_MASTER = ['consultar', 'movimentar', 'aprovar', 'gerir_acessos'] as const
export const poderMasterSchema = z.enum(PODERES_MASTER)

/** Pedido de abertura de conta: um por empresa, e é a chave de repetição de toda a jornada. */
export const pedidoAberturaSchema = z.object({
  id: z.string(),
  parceiro: z.string(),
  empresa: z.string(),
  situacao: situacaoPedidoSchema,
  solicitadoPor: z.string(),
  solicitadoEm: z.string(),
  aprovadoPor: z.string().nullable().default(null),
  aprovadoEm: z.string().nullable().default(null),
  conta: z.string().nullable().default(null),
  liberadoPor: z.string().nullable().default(null),
  liberadoEm: z.string().nullable().default(null),
})
export type PedidoAbertura = z.infer<typeof pedidoAberturaSchema>

/** Vínculo do Master à conta. */
export const vinculoMasterSchema = z.object({
  id: z.string(),
  parceiro: z.string(),
  conta: z.string(),
  pessoa: z.string(),
  nome: z.string(),
  perfil: z.literal('master'),
  poderes: poderMasterSchema.array().min(1),
  vinculadoPor: z.string(),
  vinculadoEm: z.string(),
})
export type VinculoMaster = z.infer<typeof vinculoMasterSchema>

export const aprovacaoAberturaSchema = z.strictObject({ motivo: motivoCoreSchema })
export type AprovacaoAbertura = z.infer<typeof aprovacaoAberturaSchema>
export const novoMasterSchema = z.strictObject({
  pessoa: z
    .string()
    .max(160)
    .regex(/^vinculo:[A-Za-z0-9_.:-]+$/),
  nome: texto(150),
})
export type NovoMaster = z.infer<typeof novoMasterSchema>
export const liberacaoContaSchema = z.strictObject({ motivo: motivoCoreSchema })
export type LiberacaoConta = z.infer<typeof liberacaoContaSchema>

// Saídas.
export const habilitacaoRespostaSchema = habilitacaoSchema
export const empresaRespostaSchema = empresaSchema
/** O pedido de abertura e o que nasceu dele (a conta e o Master), como o Core vê agora. */
export const pedidoContaSchema = z.object({
  pedido: z.string(),
  parceiro: z.string(),
  empresa: z.string(),
  situacao: situacaoPedidoSchema,
  solicitadoPor: z.string(),
  solicitadoEm: z.string(),
  aprovadoPor: z.string().nullable(),
  aprovadoEm: z.string().nullable(),
  conta: z
    .object({
      id: z.string(),
      agencia: z.string(),
      numero: z.string(),
      titular: z.string(),
      situacao: z.string(),
    })
    .nullable(),
  master: z
    .object({
      pessoa: z.string(),
      nome: z.string(),
      perfil: z.literal('master'),
      poderes: poderMasterSchema.array(),
      vinculadoPor: z.string(),
      vinculadoEm: z.string(),
    })
    .nullable(),
  liberadoPor: z.string().nullable(),
  liberadoEm: z.string().nullable(),
})
export type PedidoConta = z.infer<typeof pedidoContaSchema>
export const aberturaAceitaSchema = z.object({
  /** Número do pedido de abertura: o ID durável que a aprovação e a repetição usam. */
  pedido: z.string(),
  empresa: z.string(),
  parceiro: z.string(),
  situacao: z.literal('aceita'),
  habilitadoPor: z.string(),
  habilitadoEm: z.string(),
  validadoPor: z.string(),
  validadoEm: z.string(),
  aceitaPor: z.string(),
  aceitaEm: z.string(),
})
export type AberturaAceita = z.infer<typeof aberturaAceitaSchema>

const parceiroCaminho = z.object({ parceiro: identificadorSchema })
const empresaCaminho = z.object({ empresa: identificadorSchema })
const pedidoCaminho = z.object({ pedido: identificadorSchema })
const contaCaminho = z.object({ conta: identificadorSchema })

const errosEscrita = [
  'entrada_invalida',
  'idempotencia_ausente',
  'nao_autenticado',
  'chave_em_uso',
  'tente_novamente',
] as const
const base = { admin: true, parceiro: true } as const

export const rotasJornadaEmpresa = [
  {
    ...base,
    metodo: 'POST',
    caminho: '/core/v1/admin/parceiros/{parceiro}/habilitacao',
    id: 'admin.parceiros.habilitar',
    resumo: 'Habilita o parceiro para a jornada PJ.',
    caminhoParametros: parceiroCaminho,
    pedido: habilitarParceiroSchema,
    resposta: habilitacaoRespostaSchema,
    status: 201,
    escrita: true,
    erros: [...errosEscrita, 'parceiro_indisponivel'],
  },
  {
    ...base,
    metodo: 'POST',
    caminho: '/core/v1/admin/empresas',
    id: 'admin.empresas.cadastrar',
    resumo: 'Cadastra a empresa titular (só em parceiro habilitado).',
    pedido: novaEmpresaSchema,
    resposta: empresaRespostaSchema,
    status: 201,
    escrita: true,
    erros: [...errosEscrita, 'parceiro_indisponivel'],
  },
  {
    ...base,
    metodo: 'GET',
    caminho: '/core/v1/admin/empresas/{empresa}',
    id: 'admin.empresas.obter',
    resumo: 'Dados e situação de validação da empresa.',
    caminhoParametros: empresaCaminho,
    resposta: empresaRespostaSchema,
    status: 200,
    escrita: false,
    erros: ['nao_autenticado', 'nao_encontrado', 'parceiro_indisponivel'],
  },
  {
    ...base,
    metodo: 'POST',
    caminho: '/core/v1/admin/empresas/{empresa}/verificacao',
    id: 'admin.empresas.verificar',
    resumo: 'Registra o resultado da validação da empresa.',
    caminhoParametros: empresaCaminho,
    pedido: verificacaoEmpresaSchema,
    resposta: empresaRespostaSchema,
    status: 201,
    escrita: true,
    erros: [...errosEscrita, 'nao_encontrado', 'parceiro_indisponivel'],
  },
  {
    ...base,
    metodo: 'POST',
    caminho: '/core/v1/admin/empresas/{empresa}/abertura-conta',
    id: 'admin.empresas.abertura',
    resumo: 'Pede a etapa restrita de abrir conta (não cria conta nem lançamento).',
    caminhoParametros: empresaCaminho,
    pedido: aberturaContaSchema,
    resposta: aberturaAceitaSchema,
    status: 201,
    escrita: true,
    erros: [
      ...errosEscrita,
      'nao_encontrado',
      'parceiro_indisponivel',
      'sem_permissao',
      'ativacao_pendente',
    ],
  },
  {
    ...base,
    metodo: 'GET',
    caminho: '/core/v1/admin/pedidos-abertura/{pedido}',
    id: 'admin.pedidos.obter',
    resumo: 'Situação do pedido de abertura, da conta que nasceu dele e do Master.',
    caminhoParametros: pedidoCaminho,
    resposta: pedidoContaSchema,
    status: 200,
    escrita: false,
    erros: ['nao_autenticado', 'nao_encontrado', 'parceiro_indisponivel'],
  },
  {
    ...base,
    metodo: 'POST',
    caminho: '/core/v1/admin/pedidos-abertura/{pedido}/aprovacao',
    id: 'admin.pedidos.aprovar',
    resumo: 'Aprova o pedido: nasce uma única conta PJ, em abertura (sem movimentar).',
    caminhoParametros: pedidoCaminho,
    pedido: aprovacaoAberturaSchema,
    resposta: pedidoContaSchema,
    status: 201,
    escrita: true,
    erros: [
      ...errosEscrita,
      'nao_encontrado',
      'parceiro_indisponivel',
      'sem_permissao',
      'ativacao_pendente',
    ],
  },
  {
    ...base,
    metodo: 'POST',
    caminho: '/core/v1/admin/contas/{conta}/master',
    id: 'admin.contas.master.vincular',
    resumo: 'Vincula o Master à conta, com os poderes de Master.',
    caminhoParametros: contaCaminho,
    pedido: novoMasterSchema,
    resposta: pedidoContaSchema,
    status: 201,
    escrita: true,
    erros: [
      ...errosEscrita,
      'conta_inexistente',
      'parceiro_indisponivel',
      'sem_permissao',
      'conflito_versao',
    ],
  },
  {
    ...base,
    metodo: 'POST',
    caminho: '/core/v1/admin/contas/{conta}/liberacao',
    id: 'admin.contas.liberar',
    resumo: 'Libera a conta para movimentar (empresa validada e Master com poderes).',
    caminhoParametros: contaCaminho,
    pedido: liberacaoContaSchema,
    resposta: pedidoContaSchema,
    status: 201,
    escrita: true,
    erros: [
      ...errosEscrita,
      'conta_inexistente',
      'parceiro_indisponivel',
      'sem_permissao',
      'ativacao_pendente',
    ],
  },
] as const satisfies readonly RotaCore[]

export const idsDaJornadaEmpresa: ReadonlySet<string> = new Set(
  rotasJornadaEmpresa.map((rota) => rota.id),
)
