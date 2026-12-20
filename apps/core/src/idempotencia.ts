import { createHash } from 'node:crypto'
import { z } from 'zod'

// Idempotência genérica (SDD-00, 6.2): igual para toda escrita.

export const registroIdempotenciaSchema = z.object({
  parceiro: z.string(),
  escopo: z.string(),
  chave: z.string(),
  resumo: z.string(),
  status: z.number(),
  /** Corpo guardado. Em erro de negócio, só `erro` e `mensagem` (o `requisicao` é o de quem repete). */
  resposta: z.unknown(),
  operacao: z.string().nullable().default(null),
})
export type RegistroIdempotencia = z.infer<typeof registroIdempotenciaSchema>

/** JSON canônico: chaves em ordem alfabética, sem espaços, UTF-8 (mesma regra da ADR-002). */
export function jsonCanonico(valor: unknown): string {
  if (Array.isArray(valor)) return '[' + valor.map(jsonCanonico).join(',') + ']'
  if (valor && typeof valor === 'object') {
    const campos = Object.entries(valor)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([chave, item]) => JSON.stringify(chave) + ':' + jsonCanonico(item))
    return '{' + campos.join(',') + '}'
  }
  return JSON.stringify(valor) ?? 'null'
}

/** SHA-256 de `{ rota, ator, corpo }`, com o corpo já normalizado pelo schema. */
export function resumoDoPedido(rota: string, ator: string, corpo: unknown): string {
  return createHash('sha256').update(jsonCanonico({ rota, ator, corpo }), 'utf8').digest('hex')
}

export function buscarRegistro(
  registros: readonly RegistroIdempotencia[],
  parceiro: string,
  escopo: string,
  chave: string,
) {
  return registros.find(
    (item) => item.parceiro === parceiro && item.escopo === escopo && item.chave === chave,
  )
}
