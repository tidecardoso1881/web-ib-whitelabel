import { z } from 'zod'

export const identificadorSchema = z.string().trim().min(1).max(150)
export const textoSchema = z.string().trim().min(1).max(500)
export const contaSchema = z.object({ conta: identificadorSchema })
export const dataLancamentoSchema = z.union([z.iso.date(), z.iso.datetime({ offset: true })])
export const filtrosPaginaSchema = z.object({
  pagina: z.number().int().positive().optional(),
  tamanho: z.number().int().positive().max(100).optional(),
})

export function paginaSchema<T extends z.ZodType>(item: T) {
  return z.object({
    itens: z.array(item),
    total: z.number().int().nonnegative(),
    pagina: z.number().int().positive(),
    tamanho: z.number().int().positive(),
  })
}
