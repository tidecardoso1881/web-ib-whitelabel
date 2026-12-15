import { z } from 'zod'
import {
  contaSchema,
  filtrosPaginaSchema,
  identificadorSchema,
  paginaSchema,
  textoSchema,
} from './comum.ts'

export const favorecidoSchema = z.object({
  id: identificadorSchema,
  nome: textoSchema,
  documento: z
    .string()
    .trim()
    .max(18)
    .regex(/^(?:\d{11}|\d{14}|\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/),
  banco: z
    .string()
    .trim()
    .regex(/^\d{3}$/),
  agencia: z
    .string()
    .trim()
    .regex(/^\d{1,8}(?:-[\dXx])?$/),
  conta: z
    .string()
    .trim()
    .regex(/^\d{1,20}(?:-[\dXx])?$/),
  tipoConta: z.enum(['corrente', 'poupanca', 'pagamento']),
  apelido: textoSchema.optional(),
})

export const listarFavorecidosSchema = contaSchema.extend(filtrosPaginaSchema.shape)
export const paginaFavorecidosSchema = paginaSchema(favorecidoSchema)
export const salvarFavorecidoSchema = contaSchema.extend({
  favorecido: favorecidoSchema.partial({ id: true }),
})
export const removerFavorecidoSchema = contaSchema.extend({ id: identificadorSchema })
export const remocaoFavorecidoSchema = z.object({ removido: z.boolean() })

export type Favorecido = z.infer<typeof favorecidoSchema>

export interface FavorecidosServico {
  /** GET /contas/{conta}/favorecidos?pagina=&tamanho= */
  listar(
    entrada: z.infer<typeof listarFavorecidosSchema>,
  ): Promise<z.infer<typeof paginaFavorecidosSchema>>
  /** POST /contas/{conta}/favorecidos ou PUT /contas/{conta}/favorecidos/{id} */
  salvar(entrada: z.infer<typeof salvarFavorecidoSchema>): Promise<Favorecido>
  /** DELETE /contas/{conta}/favorecidos/{id} */
  remover(
    entrada: z.infer<typeof removerFavorecidoSchema>,
  ): Promise<z.infer<typeof remocaoFavorecidoSchema>>
}
