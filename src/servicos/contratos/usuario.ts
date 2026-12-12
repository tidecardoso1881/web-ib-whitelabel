import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum'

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

export type Perfil = z.infer<typeof perfilSchema>
export type DadosCadastrais = z.infer<typeof dadosCadastraisSchema>
export type Seguranca = z.infer<typeof segurancaSchema>
export type Dispositivo = z.infer<typeof dispositivoSchema>

export interface UsuarioServico {
  /** GET /usuarios/{usuario}/perfil */
  perfil(entrada: z.infer<typeof usuarioSchema>): Promise<Perfil>
  /** GET /usuarios/{usuario}/dados-cadastrais?conta= */
  dadosCadastrais(entrada: z.infer<typeof dadosCadastraisEntradaSchema>): Promise<DadosCadastrais>
  /** GET /usuarios/{usuario}/seguranca */
  seguranca(entrada: z.infer<typeof usuarioSchema>): Promise<Seguranca>
  /** GET /usuarios/{usuario}/dispositivos */
  dispositivos(entrada: z.infer<typeof usuarioSchema>): Promise<Dispositivo[]>
}
