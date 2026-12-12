import type { Armazenamento } from '@/servicos/http'
import { notificarMudanca } from '@/servicos/simulado/assinaturas'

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
let sessaoEmMemoria: string | null = null
let armazenamentoSessao: Armazenamento = {
  get: () => sessaoEmMemoria,
  set: (_, valor) => {
    sessaoEmMemoria = valor
  },
}

export function configurarArmazenamentoSessao(armazenamento: Armazenamento) {
  armazenamentoSessao = armazenamento
}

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
  const raw = armazenamentoSessao.get(KEY)
  if (raw !== cacheRaw) {
    cacheRaw = raw
    cacheValue = parse(raw)
  }
  return cacheValue
}

function write(session: DemoSession | null) {
  armazenamentoSessao.set(KEY, session ? JSON.stringify(session) : null)
  listeners.forEach((fn) => fn())
  notificarMudanca('contas')
}

export const startSession = (userId: string) =>
  write({ userId, accountId: null, startedAt: Date.now() })

export function chooseAccount(accountId: string) {
  const current = readSession()
  if (current) write({ ...current, accountId })
}

export const endSession = () => write(null)

export function assinarSessao(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
