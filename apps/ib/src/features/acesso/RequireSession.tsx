import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useSession } from '@/servicos/react'

/**
 * Portão do banco: sem sessão volta ao login; sem conta escolhida, à escolha da conta.
 * Usa `replace`, então o botão Voltar do navegador não reabre o portal depois de sair.
 */
export function RequireSession({
  children,
  needAccount = true,
}: {
  children: ReactNode
  needAccount?: boolean
}) {
  const session = useSession()
  if (!session) return <Navigate to="/entrar" replace />
  if (needAccount && !session.accountId) return <Navigate to="/entrar/conta" replace />
  return children
}
