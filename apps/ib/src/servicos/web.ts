import { chooseAccount, configurarArmazenamentoSessao, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { isPortalPreview } from '@/lib/portalPreview'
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

if (isPortalPreview) {
  // A prévia usa os armazenamentos em memória que os serviços já têm por padrão.
  startSession(demoUser.id)
  const account = demoUser.contas[0]
  if (account) chooseAccount(account.id)
} else if (typeof window !== 'undefined') {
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
