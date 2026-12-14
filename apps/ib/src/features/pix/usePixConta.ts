import { usePixDadosLegado, useSession } from '@/servicos/react'
import { findAccount } from '@/demo/usuarios'

/** Conta escolhida e os dados do Pix dela. Toda tela do Pix começa por aqui. */
export function usePixConta() {
  const session = useSession()
  const account = findAccount(session?.accountId)
  const dados = usePixDadosLegado(account?.id)
  return { account, dados }
}
