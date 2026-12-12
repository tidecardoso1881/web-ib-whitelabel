import { servicos } from '@/servicos'
import { useConsulta, useSession } from '@/servicos/react'

/** Id do usuário da sessão ('' sem sessão). */
export function useUsuarioId() {
  return useSession()?.userId ?? ''
}

/** Id da conta escolhida na sessão ('' sem conta). */
export function useContaId() {
  return useSession()?.accountId ?? ''
}

/** Perfil do usuário logado, sempre atualizado (nome, iniciais, e-mail, celular...). */
export function usePerfil() {
  const usuario = useUsuarioId()
  return useConsulta(
    usuario ? ['usuario', usuario] : null,
    () => servicos.usuario.perfil({ usuario }),
    [usuario],
  )
}
