import { useSyncExternalStore } from 'react'
import { findAccount, type DemoAccount } from './usuarios'

export type ContaId = string | null | undefined

/** Cada módulo lê e grava somente a sua própria chave versionada. */
export function criarLojaConta<T>(modulo: string, inicial: (conta: DemoAccount) => T) {
  const prefixo = `ib:${modulo}:`
  const versao = 1
  const listeners = new Set<() => void>()
  const cache = new Map<string, { raw: string | null; dados: T }>()
  const lerRaw = (key: string) => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }

  function ler(conta: ContaId): T | null {
    const account = findAccount(conta)
    if (!account) return null
    const raw = lerRaw(prefixo + account.id)
    const anterior = cache.get(account.id)
    if (anterior?.raw === raw) return anterior.dados

    let dados = inicial(account)
    try {
      const salvo = JSON.parse(raw ?? 'null') as { v: number; data: T } | null
      if (salvo?.v === versao && salvo.data != null) dados = salvo.data
    } catch {
      // Um registro antigo ou corrompido volta à demonstração inicial.
    }
    cache.set(account.id, { raw, dados })
    return dados
  }

  function gravar(conta: string, dados: T) {
    const key = prefixo + conta
    try {
      localStorage.setItem(key, JSON.stringify({ v: versao, data: dados }))
    } catch {
      // A atualização continua disponível na aba atual.
    }
    cache.set(conta, { raw: lerRaw(key), dados })
    listeners.forEach((fn) => fn())
  }

  function inscrever(fn: () => void) {
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith(prefixo)) fn()
    }
    listeners.add(fn)
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(fn)
      window.removeEventListener('storage', onStorage)
    }
  }

  function useDados(conta: ContaId) {
    return useSyncExternalStore(
      inscrever,
      () => ler(conta),
      () => null,
    )
  }

  return { ler, gravar, useDados }
}
