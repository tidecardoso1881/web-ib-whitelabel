import { createContext } from 'react'

interface Navegacao {
  rotaLiberada: (rota: string) => boolean
  recursoLiberado: (id: string) => boolean
  abrirContato?: () => void
  previa?: {
    areas: readonly string[]
    incluiPagina: (rota: string) => boolean
    incluiAtalho: (rota: string) => boolean
  }
}

/** Informações fornecidas pelo app para menus, atalhos e estados de bloqueio. */
export const NavegacaoContext = createContext<Navegacao>({
  rotaLiberada: () => true,
  recursoLiberado: () => true,
})
