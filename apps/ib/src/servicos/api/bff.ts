import { z } from 'zod'
import { readSession } from '@/demo/session'
import { ErroServico, normalizarErroServico } from '../http'

const falhaSchema = z.object({
  erro: z.enum(['validacao', 'nao-encontrado', 'nao-autorizado', 'limite', 'indisponivel']),
  mensagem: z.string(),
})

export async function chamar<T>(
  rota: string,
  schema: z.ZodType<T>,
  simular: () => Promise<T>,
  corpo?: unknown,
): Promise<T> {
  const sessao = readSession()
  if (!sessao) throw new ErroServico('nao-autorizado', 'Entre no banco para acessar suas contas.')
  try {
    const base = import.meta.env.VITE_API_URL ?? '/api'
    const resposta = await fetch(base.replace(/\/$/, '') + rota, {
      headers: {
        'X-Sessao': sessao.userId,
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
      },
      ...(corpo !== undefined && { method: 'POST', body: JSON.stringify(corpo) }),
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    if (resposta.status === 501) return simular()
    const dados: unknown = await resposta.json()
    if (!resposta.ok) {
      const { erro, mensagem } = falhaSchema.parse(dados)
      throw new ErroServico(erro, mensagem)
    }
    return schema.parse(dados)
  } catch (erro) {
    throw normalizarErroServico(erro)
  }
}
