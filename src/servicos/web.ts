import { configurarArmazenamentoSessao } from '@/demo/session'
import { configurarArmazenamentoSimulado, type Armazenamento } from './http'
import { notificarMudanca } from './simulado/assinaturas'

const armazenamentoNavegador: Armazenamento = {
  get(chave) {
    try {
      return localStorage.getItem(chave)
    } catch {
      return null
    }
  },
  set(chave, valor) {
    if (valor === null) localStorage.removeItem(chave)
    else localStorage.setItem(chave, valor)
  },
}

if (typeof window !== 'undefined') {
  configurarArmazenamentoSimulado(armazenamentoNavegador)
  configurarArmazenamentoSessao({
    get: (chave) => sessionStorage.getItem(chave),
    set(chave, valor) {
      if (valor === null) sessionStorage.removeItem(chave)
      else sessionStorage.setItem(chave, valor)
    },
  })
  window.addEventListener('storage', ({ key }) => {
    const dominio = key?.match(/^ib:([^:]+):/)?.[1]
    if (dominio) notificarMudanca(dominio)
    else if (key === null) notificarMudanca()
  })
}
