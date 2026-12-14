import { armazenamentoSimulado } from '@/servicos/http'
import { notificarMudanca } from '@/servicos/simulado/assinaturas'
import { findAccount, type DemoAccount } from './usuarios'

export type ContaId = string | null | undefined

/** Cada módulo lê e grava somente a sua própria chave versionada. */
export function criarLojaConta<T>(modulo: string, inicial: (conta: DemoAccount) => T) {
  const prefixo = `ib:${modulo}:`
  const versao = 1
  const cache = new Map<string, { raw: string | null; dados: T }>()
  const lerRaw = (key: string) => {
    try {
      return armazenamentoSimulado().get(key)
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
      armazenamentoSimulado().set(key, JSON.stringify({ v: versao, data: dados }))
    } catch {
      // A atualização continua disponível na aba atual.
    }
    cache.set(conta, { raw: lerRaw(key), dados })
    notificarMudanca(modulo)
  }

  return { ler, gravar }
}
