/**
 * Sessão da demonstração, guardada só enquanto a aba está aberta (sessionStorage).
 * Nunca guarda senha nem token: só quem entrou, a conta escolhida e quando.
 */
export interface DemoSession {
  userId: string
  accountId: string | null
  startedAt: number
}

export const CHAVE_SESSAO = 'ib:session'

export function lerSessao(raw: string | null): DemoSession | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<DemoSession>
    if (typeof v.userId !== 'string' || typeof v.startedAt !== 'number') return null
    return {
      userId: v.userId,
      accountId: typeof v.accountId === 'string' ? v.accountId : null,
      startedAt: v.startedAt,
    }
  } catch {
    return null
  }
}
