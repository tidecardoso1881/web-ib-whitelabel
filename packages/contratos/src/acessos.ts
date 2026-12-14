import { z } from 'zod'
import { isValidCpf, maskCpf } from './cpf.ts'
import { contaSchema, identificadorSchema, textoSchema } from './comum.ts'

/** Perfis de acesso da conta e o que cada um pode fazer por área (matriz só de leitura). */
export const perfilDeAcessoSchema = z.enum(['administrador', 'aprovador', 'operador', 'consulta'])
export const statusUsuarioSchema = z.enum(['ativo', 'bloqueado', 'convite-enviado'])

export const PERFIL_LABEL: Record<z.infer<typeof perfilDeAcessoSchema>, string> = {
  administrador: 'Administrador',
  aprovador: 'Aprovador',
  operador: 'Operador',
  consulta: 'Consulta',
}

export const STATUS_LABEL: Record<z.infer<typeof statusUsuarioSchema>, string> = {
  ativo: 'Ativo',
  bloqueado: 'Bloqueado',
  'convite-enviado': 'Convite enviado',
}

export const usuarioDaContaSchema = z.object({
  id: identificadorSchema,
  nome: textoSchema,
  email: z.email(),
  cpfMascarado: z.string().regex(/^\*{3}\.\d{3}\.\d{3}-\*{2}$/),
  perfil: perfilDeAcessoSchema,
  /** Valor máximo, em reais, que a pessoa aprova sozinha. */
  alcada: z.number().nonnegative().max(100_000_000),
  status: statusUsuarioSchema,
  criadoEm: z.iso.datetime(),
  /** É a pessoa que está usando o banco agora (não pode bloquear a si mesma). */
  eu: z.boolean(),
})

/** Quem está fazendo a ação (vai para o histórico). */
export const executorSchema = z.object({ executadoPor: identificadorSchema })

export const listarUsuariosSchema = contaSchema.extend({
  /** Usuário logado, para marcar `eu`. */
  usuario: identificadorSchema,
  busca: z.string().trim().max(80).optional(),
  status: statusUsuarioSchema.optional(),
})

export const novoUsuarioSchema = contaSchema.extend({
  ...executorSchema.shape,
  nome: z.string().trim().min(3).max(80),
  cpf: z.string().refine(isValidCpf, 'CPF inválido'),
  email: z.email().max(120),
  perfil: perfilDeAcessoSchema,
  alcada: z.number().nonnegative().max(100_000_000),
})

export const atualizarUsuarioSchema = contaSchema.extend({
  ...executorSchema.shape,
  id: identificadorSchema,
  perfil: perfilDeAcessoSchema.optional(),
  alcada: z.number().nonnegative().max(100_000_000).optional(),
})

export const bloquearUsuarioSchema = contaSchema.extend({
  ...executorSchema.shape,
  id: identificadorSchema,
  bloquear: z.boolean(),
})

export const areaDePermissaoSchema = z.enum([
  'Extrato',
  'Pix',
  'Transferências e pagamentos',
  'Cobrança',
  'Aprovações',
  'Cartões',
  'Limites',
  'Gestão de acessos',
])

export const permissaoSchema = z.object({
  consultar: z.boolean(),
  incluir: z.boolean(),
  aprovar: z.boolean(),
  administrar: z.boolean(),
})

export const matrizDoPerfilSchema = z.object({
  perfil: perfilDeAcessoSchema,
  areas: z.array(z.object({ area: areaDePermissaoSchema, permissoes: permissaoSchema })),
})

export const registroSchema = z.object({
  id: identificadorSchema,
  quando: z.iso.datetime(),
  quem: textoSchema,
  acao: textoSchema,
  alvo: textoSchema,
})

export type UsuarioDaConta = z.infer<typeof usuarioDaContaSchema>
export type PerfilDeAcesso = z.infer<typeof perfilDeAcessoSchema>
export type StatusUsuario = z.infer<typeof statusUsuarioSchema>
export type MatrizDoPerfil = z.infer<typeof matrizDoPerfilSchema>
export type RegistroDeAcesso = z.infer<typeof registroSchema>

export const mascararCpf = (cpf: string) =>
  maskCpf(cpf).replace(/^\d{3}(\.\d{3}\.\d{3}-)\d{2}$/, '***$1**')

export interface AcessosServico {
  /** GET /contas/{conta}/usuarios?busca=&status= */
  listar(entrada: z.infer<typeof listarUsuariosSchema>): Promise<UsuarioDaConta[]>
  /** POST /contas/{conta}/usuarios (convite) */
  criar(entrada: z.infer<typeof novoUsuarioSchema>): Promise<UsuarioDaConta>
  /** PATCH /contas/{conta}/usuarios/{id} */
  atualizar(entrada: z.infer<typeof atualizarUsuarioSchema>): Promise<UsuarioDaConta>
  /** POST /contas/{conta}/usuarios/{id}/bloqueio */
  bloquear(entrada: z.infer<typeof bloquearUsuarioSchema>): Promise<UsuarioDaConta>
  /** GET /contas/{conta}/perfis */
  perfis(entrada: z.infer<typeof contaSchema>): Promise<MatrizDoPerfil[]>
  /** GET /contas/{conta}/acessos/historico (mais recente primeiro) */
  historico(entrada: z.infer<typeof contaSchema>): Promise<RegistroDeAcesso[]>
}
