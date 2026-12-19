import { useSyncExternalStore } from 'react'

/** Estado compartilhado entre as telas do início (o provedor da sessão fica no layout, que não é desta tela). */
export function criarStore<T>(inicial: T) {
  let atual = inicial
  const ouvintes = new Set<() => void>()
  const assinar = (ouvinte: () => void) => {
    ouvintes.add(ouvinte)
    return () => {
      ouvintes.delete(ouvinte)
    }
  }
  // Hook nomeado: a regra de hooks só aceita `useSyncExternalStore` dentro de função que comece com "use".
  function useStore() {
    return useSyncExternalStore(assinar, () => atual)
  }
  return {
    ler: () => atual,
    definir(proximo: T | ((anterior: T) => T)) {
      const valor = typeof proximo === 'function' ? (proximo as (anterior: T) => T)(atual) : proximo
      if (Object.is(valor, atual)) return
      atual = valor
      ouvintes.forEach((ouvinte) => ouvinte())
    },
    usar: useStore,
    assinar,
  }
}

/** Valores escondidos ou à mostra em todas as telas do início. */
export const valoresOcultos = criarStore(false)
