import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'

export const usuarioSchema = z.object({ usuario: identificadorSchema })
export const dadosCadastraisEntradaSchema = usuarioSchema.extend({
  conta: identificadorSchema.optional(),
})

const contatoSchema = z.object({
  email: z.email(),
  telefone: textoSchema,
})

export const perfilSchema = z.object({
  id: identificadorSchema,
  nome: textoSchema,
  iniciais: z.string().min(1).max(2),
  cargo: textoSchema,
  email: z.email(),
  celular: textoSchema,
  cpfMascarado: z.string().regex(/^\*{3}\.\d{3}\.\d{3}-\*{2}$/),
  perfilAcesso: textoSchema,
  ultimoAcessoEm: z.iso.datetime(),
})

export const dadosCadastraisSchema = z.object({
  empresa: z.object({
    razaoSocial: textoSchema,
    nomeFantasia: textoSchema,
    cnpj: textoSchema,
    aberturaEm: z.iso.date(),
    natureza: textoSchema,
  }),
  endereco: z.object({
    logradouro: textoSchema,
    numero: textoSchema,
    bairro: textoSchema,
    cidade: textoSchema,
    uf: z.string().length(2),
    cep: textoSchema,
  }),
  contato: contatoSchema,
  representantes: z.array(
    perfilSchema.pick({ nome: true, cpfMascarado: true, cargo: true }).extend({
      poderes: textoSchema,
    }),
  ),
  conta: z.object({
    id: identificadorSchema,
    agencia: textoSchema,
    numero: textoSchema,
  }),
})

export const segurancaSchema = z.object({
  token: z.object({
    status: z.enum(['ativo', 'bloqueado']),
    serieMascarada: textoSchema,
  }),
  acessos: z.array(
    z.object({
      id: identificadorSchema,
      data: z.iso.datetime(),
      dispositivo: textoSchema,
      resultado: z.enum(['permitido', 'negado']),
    }),
  ),
})

export const dispositivoSchema = z.object({
  id: identificadorSchema,
  nome: textoSchema,
  navegador: textoSchema,
  localAproximado: textoSchema,
  ultimoUsoEm: z.iso.datetime(),
  atual: z.boolean(),
})

export const dispositivosSchema = z.array(dispositivoSchema)

/** Celular no formato da tela: (11) 91234-5678 ou (11) 1234-5678. */
export const celularSchema = z
  .string()
  .trim()
  .regex(/^\(\d{2}\) \d{4,5}-\d{4}$/)

export const atualizarPerfilSchema = usuarioSchema.extend({
  nome: z.string().trim().min(3).max(80),
  email: z.email().max(120),
  celular: celularSchema,
})

export const solicitarAlteracaoSchema = dadosCadastraisEntradaSchema.extend({
  motivo: z.string().trim().min(10).max(500),
})

export const solicitacaoAlteracaoSchema = z.object({
  protocolo: z.string().regex(/^ALT-\d{8}-\d{3}$/),
  motivo: textoSchema,
  criadaEm: z.iso.datetime(),
  status: z.enum(['em-analise']),
})

export const solicitacoesSchema = z.array(solicitacaoAlteracaoSchema)

export const trocarSenhaSchema = usuarioSchema.extend({
  atual: z.string().regex(/^\d{6,8}$/),
  nova: z.string().regex(/^\d{8}$/),
})

export const senhaTrocadaSchema = z.object({ alteradaEm: z.iso.datetime() })

export const removerDispositivoSchema = usuarioSchema.extend({ dispositivo: identificadorSchema })

export const ativarTokenSchema = usuarioSchema.extend({ codigo: z.string().regex(/^\d{6}$/) })

export const tokenSchema = segurancaSchema.shape.token

/** Código que a demonstração recusa ao ativar um novo token (como no login). */
export const CODIGO_TOKEN_RECUSADO = '000000'

export interface RegraSenha {
  id: 'tamanho' | 'numerica' | 'sequencia' | 'repeticao' | 'diferente'
  texto: string
  ok: boolean
}

const sequencia = (s: string) => {
  const passos = [...s].slice(1).map((c, i) => Number(c) - Number(s[i]))
  return passos.length > 0 && (passos.every((p) => p === 1) || passos.every((p) => p === -1))
}

/** Regras da nova senha eletrônica, marcadas uma a uma (a tela mostra todas em tempo real). */
export function regrasDaSenha(nova: string, atual: string): RegraSenha[] {
  const numerica = /^\d*$/.test(nova)
  return [
    { id: 'tamanho', texto: '8 dígitos', ok: nova.length === 8 },
    { id: 'numerica', texto: 'Só números', ok: nova.length > 0 && numerica },
    {
      id: 'sequencia',
      texto: 'Sem sequência (como 12345678)',
      ok: nova.length > 0 && numerica && !sequencia(nova),
    },
    {
      id: 'repeticao',
      texto: 'Sem todos os dígitos iguais (como 11111111)',
      ok: nova.length > 0 && numerica && !/^(\d)\1+$/.test(nova),
    },
    { id: 'diferente', texto: 'Diferente da atual', ok: nova.length > 0 && nova !== atual },
  ]
}

export type Perfil = z.infer<typeof perfilSchema>
export type DadosCadastrais = z.infer<typeof dadosCadastraisSchema>
export type Seguranca = z.infer<typeof segurancaSchema>
export type Dispositivo = z.infer<typeof dispositivoSchema>
export type SolicitacaoAlteracao = z.infer<typeof solicitacaoAlteracaoSchema>
export type TokenSeguranca = z.infer<typeof tokenSchema>

export interface UsuarioServico {
  /** GET /usuarios/{usuario}/perfil */
  perfil(entrada: z.infer<typeof usuarioSchema>): Promise<Perfil>
  /** GET /usuarios/{usuario}/dados-cadastrais?conta= */
  dadosCadastrais(entrada: z.infer<typeof dadosCadastraisEntradaSchema>): Promise<DadosCadastrais>
  /** GET /usuarios/{usuario}/seguranca */
  seguranca(entrada: z.infer<typeof usuarioSchema>): Promise<Seguranca>
  /** GET /usuarios/{usuario}/dispositivos */
  dispositivos(entrada: z.infer<typeof usuarioSchema>): Promise<Dispositivo[]>
  /** PATCH /usuarios/{usuario}/perfil */
  atualizarPerfil(entrada: z.infer<typeof atualizarPerfilSchema>): Promise<Perfil>
  /** GET /usuarios/{usuario}/solicitacoes-alteracao?conta= */
  solicitacoes(
    entrada: z.infer<typeof dadosCadastraisEntradaSchema>,
  ): Promise<SolicitacaoAlteracao[]>
  /** POST /usuarios/{usuario}/solicitacoes-alteracao */
  solicitarAlteracao(
    entrada: z.infer<typeof solicitarAlteracaoSchema>,
  ): Promise<SolicitacaoAlteracao>
  /** POST /usuarios/{usuario}/senha */
  trocarSenha(
    entrada: z.infer<typeof trocarSenhaSchema>,
  ): Promise<z.infer<typeof senhaTrocadaSchema>>
  /** DELETE /usuarios/{usuario}/dispositivos/{dispositivo} */
  removerDispositivo(entrada: z.infer<typeof removerDispositivoSchema>): Promise<Dispositivo[]>
  /** POST /usuarios/{usuario}/token/bloqueio */
  bloquearToken(entrada: z.infer<typeof usuarioSchema>): Promise<TokenSeguranca>
  /** POST /usuarios/{usuario}/token/ativacao */
  ativarNovoToken(entrada: z.infer<typeof ativarTokenSchema>): Promise<TokenSeguranca>
}
