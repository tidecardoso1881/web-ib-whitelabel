import { CHAVE_SESSAO, lerSessao, type DemoSession } from '@ib/contratos/sessao'
import type { Armazenamento } from '@/servicos/http'
import { notificarMudanca } from '@/servicos/simulado/assinaturas'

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

export function readSession(): DemoSession | null {
  const raw = armazenamentoSessao.get(CHAVE_SESSAO)
  if (raw !== cacheRaw) {
    cacheRaw = raw
    cacheValue = lerSessao(raw)
  }
  return cacheValue
}

function write(session: DemoSession | null) {
  armazenamentoSessao.set(CHAVE_SESSAO, session ? JSON.stringify(session) : null)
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
