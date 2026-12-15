import { z } from 'zod'
import { filtrosPaginaSchema, identificadorSchema, paginaSchema, textoSchema } from './comum.ts'
import { usuarioSchema } from './usuario.ts'

export const tipoNotificacaoSchema = z.enum(['transacoes', 'seguranca', 'aprovacoes', 'avisos'])

export const notificacaoSchema = z.object({
  id: identificadorSchema,
  tipo: tipoNotificacaoSchema,
  titulo: textoSchema,
  mensagem: textoSchema,
  criadaEm: z.iso.datetime(),
  lida: z.boolean(),
  destino: z.enum(['extrato', 'seguranca', 'aprovacoes']).optional(),
})

export const listarNotificacoesSchema = usuarioSchema.extend({
  ...filtrosPaginaSchema.shape,
  tipo: tipoNotificacaoSchema.optional(),
  naoLidas: z.boolean().optional(),
})

const idsSchema = z.array(identificadorSchema).min(1).max(100)
export const marcarNotificacoesSchema = usuarioSchema.extend({ ids: idsSchema })
export const limparNotificacoesSchema = usuarioSchema.extend({ ids: idsSchema.optional() })

export const paginaNotificacoesSchema = paginaSchema(notificacaoSchema).extend({
  naoLidas: z.number().int().nonnegative(),
})
export const notificacoesAlteradasSchema = z.object({
  alteradas: z.number().int().nonnegative(),
  naoLidas: z.number().int().nonnegative(),
})

export type Notificacao = z.infer<typeof notificacaoSchema>
export type PaginaNotificacoes = z.infer<typeof paginaNotificacoesSchema>
export type NotificacoesAlteradas = z.infer<typeof notificacoesAlteradasSchema>

export interface NotificacoesServico {
  /** GET /usuarios/{usuario}/notificacoes?pagina=&tamanho=&tipo=&naoLidas= */
  listar(entrada: z.infer<typeof listarNotificacoesSchema>): Promise<PaginaNotificacoes>
  /** PATCH /usuarios/{usuario}/notificacoes */
  marcarLidas(entrada: z.infer<typeof marcarNotificacoesSchema>): Promise<NotificacoesAlteradas>
  /** DELETE /usuarios/{usuario}/notificacoes */
  limpar(entrada: z.infer<typeof limparNotificacoesSchema>): Promise<NotificacoesAlteradas>
}
