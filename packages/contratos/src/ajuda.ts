import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'
import { usuarioSchema } from './usuario.ts'

/** Ajuda e perguntas frequentes (E12 · H12.9). Textos escritos para uma empresa cliente. */
export const perguntaSchema = z.object({
  id: identificadorSchema,
  pergunta: textoSchema,
  resposta: z.string().trim().min(1).max(1000),
})

export const categoriaAjudaSchema = z.object({
  id: identificadorSchema,
  nome: textoSchema,
  perguntas: z.array(perguntaSchema),
})

export const atendimentoSchema = z.object({
  telefones: z.array(z.object({ rotulo: textoSchema, numero: textoSchema })),
  horario: textoSchema,
})

export const centralDeAjudaSchema = z.object({
  categorias: z.array(categoriaAjudaSchema),
  atendimento: atendimentoSchema,
})

export const votoSchema = z.enum(['ajudou', 'nao-ajudou'])

export const avaliarPerguntaSchema = usuarioSchema.extend({
  pergunta: identificadorSchema,
  voto: votoSchema,
})

/** Voto de cada pergunta já avaliada pelo usuário. */
export const avaliacoesSchema = z.record(identificadorSchema, votoSchema)

export type CentralDeAjuda = z.infer<typeof centralDeAjudaSchema>
export type CategoriaAjuda = z.infer<typeof categoriaAjudaSchema>
export type PerguntaAjuda = z.infer<typeof perguntaSchema>
export type VotoAjuda = z.infer<typeof votoSchema>
export type AvaliacoesAjuda = z.infer<typeof avaliacoesSchema>

export interface AjudaServico {
  /** GET /ajuda (categorias, perguntas e dados de atendimento) */
  central(): Promise<CentralDeAjuda>
  /** GET /usuarios/{usuario}/ajuda/avaliacoes */
  avaliacoes(entrada: z.infer<typeof usuarioSchema>): Promise<AvaliacoesAjuda>
  /** PUT /usuarios/{usuario}/ajuda/avaliacoes/{pergunta} */
  avaliar(entrada: z.infer<typeof avaliarPerguntaSchema>): Promise<AvaliacoesAjuda>
}
