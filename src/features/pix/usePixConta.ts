import { usePixDados } from '@/demo/pix'
import { useSession } from '@/demo/session'
import { findAccount } from '@/demo/usuarios'

/** Conta escolhida e os dados do Pix dela. Toda tela do Pix começa por aqui. */
export function usePixConta() {
  const session = useSession()
  const account = findAccount(session?.accountId)
  const dados = usePixDados(account?.id)
  return { account, dados }
}
