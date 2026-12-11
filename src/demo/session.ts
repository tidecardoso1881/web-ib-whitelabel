import { useSyncExternalStore } from 'react'

/**
 * Sessão da demonstração, guardada só enquanto a aba está aberta (sessionStorage).
 * Nunca guarda senha nem token: só quem entrou, a conta escolhida e quando.
 */
export interface DemoSession {
  userId: string
  accountId: string | null
  startedAt: number
}

const KEY = 'ib:session'
const listeners = new Set<() => void>()
let cacheRaw: string | null = null
let cacheValue: DemoSession | null = null

function parse(raw: string | null): DemoSession | null {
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

export function readSession(): DemoSession | null {
  const raw = typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(KEY)
  if (raw !== cacheRaw) {
    cacheRaw = raw
    cacheValue = parse(raw)
  }
  return cacheValue
}

function write(session: DemoSession | null) {
  if (session) sessionStorage.setItem(KEY, JSON.stringify(session))
  else sessionStorage.removeItem(KEY)
  listeners.forEach((fn) => fn())
}

export const startSession = (userId: string) =>
  write({ userId, accountId: null, startedAt: Date.now() })

export function chooseAccount(accountId: string) {
  const current = readSession()
  if (current) write({ ...current, accountId })
}

export const endSession = () => write(null)

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Sessão atual; a tela se atualiza quando alguém entra, troca de conta ou sai. */
export function useSession() {
  return useSyncExternalStore(subscribe, readSession, () => null)
}
