import { useState } from 'react'
import { PasswordDialog } from '@/components/security/PasswordDialog'
import { TokenDialog } from '@/components/security/TokenDialog'

/** Na demonstração, qualquer senha de 6 dígitos entra; no token, tudo menos este código. */
export const TOKEN_RECUSADO = '000000'

/**
 * Confirma uma operação da área do usuário com senha eletrônica e token, como no login.
 * Uso: `const auth = useAutorizar()`; chame `auth.ask('Salvar seus dados', () => salvar())` e
 * renderize `{auth.dialogs}` na tela. Só roda a ação depois do token aceito.
 */
export function useAutorizar() {
  const [passo, setPasso] = useState<'fechado' | 'senha' | 'token'>('fechado')
  const [descricao, setDescricao] = useState('')
  const [aoConfirmar, setAoConfirmar] = useState<(() => void) | null>(null)
  const [erro, setErro] = useState<string>()

  const ask = (para: string, fn: () => void) => {
    setDescricao(para)
    setAoConfirmar(() => fn)
    setErro(undefined)
    setPasso('senha')
  }
  const fechar = () => setPasso('fechado')

  const dialogs = (
    <>
      <PasswordDialog
        open={passo === 'senha'}
        onOpenChange={(aberto) => !aberto && fechar()}
        description={`Digite a sua senha eletrônica para confirmar: ${descricao}`}
        onConfirm={() => setPasso('token')}
      />
      <TokenDialog
        open={passo === 'token'}
        onOpenChange={(aberto) => !aberto && fechar()}
        error={erro}
        onConfirm={(codigo) => {
          if (codigo === TOKEN_RECUSADO) {
            setErro('Token inválido ou expirado. Gere um novo código no aplicativo.')
            return
          }
          fechar()
          aoConfirmar?.()
        }}
      />
    </>
  )
  return { ask, dialogs, ocupado: passo !== 'fechado' }
}
