import { useSyncExternalStore } from 'react'

/**
 * "Ocultar valores": vale para todo valor em dinheiro do banco e fica guardado no
 * navegador, então continua ligado depois de sair e entrar de novo.
 */
const KEY = 'ib:hide-values'
const listeners = new Set<() => void>()

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function setHideValues(hide: boolean) {
  try {
    if (hide) localStorage.setItem(KEY, '1')
    else localStorage.removeItem(KEY)
  } catch {
    /* navegador sem armazenamento: vale só nesta tela */
  }
  listeners.forEach((fn) => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useHideValues() {
  return useSyncExternalStore(subscribe, read, () => false)
}
