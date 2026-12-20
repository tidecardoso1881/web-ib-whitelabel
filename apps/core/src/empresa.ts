import { z } from 'zod'
import { identificadorSchema } from '@ib/contratos/comum'
import { motivoCoreSchema, type RotaCore } from '@ib/contratos/core-fundacao'

// Jornada PJ do Core (P135): habilitar o parceiro, cadastrar e validar a empresa titular e pedir a
// etapa restrita (abrir conta). Estas rotas são internas da retaguarda e ainda NÃO estão em `rotasCoreV1`
// (o contrato é do arquiteto); por isso moram aqui e o servidor as soma à tabela de rotas.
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

// Saídas.
export const habilitacaoRespostaSchema = habilitacaoSchema
export const empresaRespostaSchema = empresaSchema
export const aberturaAceitaSchema = z.object({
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

const errosEscrita = ['entrada_invalida', 'idempotencia_ausente', 'nao_autenticado'] as const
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
    erros: [...errosEscrita, 'nao_encontrado', 'parceiro_indisponivel', 'sem_permissao'],
  },
] as const satisfies readonly RotaCore[]

export const idsDaJornadaEmpresa: ReadonlySet<string> = new Set(
  rotasJornadaEmpresa.map((rota) => rota.id),
)
