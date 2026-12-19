import { createContext, useContext } from 'react'
import type { ContaBancaria } from '@ib/contratos/contas'
export const Sessao = createContext<{
  conta: ContaBancaria | null
  definir: (conta: ContaBancaria | null) => void
} | null>(null)
export function useSessao() {
  const sessao = useContext(Sessao)
  if (!sessao) throw new Error('Sessão indisponível.')
  return sessao
}
