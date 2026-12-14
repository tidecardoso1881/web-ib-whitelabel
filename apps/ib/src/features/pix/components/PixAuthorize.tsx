import { useState } from 'react'
import { PasswordDialog } from '@/components/security/PasswordDialog'
import { TokenDialog } from '@/components/security/TokenDialog'

/** Na demonstração, qualquer senha de 6 dígitos entra; no token, tudo menos este código. */
export const PIX_TOKEN_RECUSADO = '000000'

/**
 * Confirma uma operação do Pix com senha eletrônica e token, como no login.
 * Uso: `const auth = usePixAuthorize()`; chame `auth.ask(() => enviar())` e
 * renderize `{auth.dialogs}` na tela.
 */
export function usePixAuthorize() {
  const [step, setStep] = useState<'off' | 'senha' | 'token'>('off')
  const [onOk, setOnOk] = useState<(() => void) | null>(null)
  const [error, setError] = useState<string>()

  const ask = (fn: () => void) => {
    setOnOk(() => fn)
    setError(undefined)
    setStep('senha')
  }
  const close = () => setStep('off')

  const dialogs = (
    <>
      <PasswordDialog
        open={step === 'senha'}
        onOpenChange={(open) => !open && close()}
        description="Digite a sua senha eletrônica para confirmar o Pix"
        onConfirm={() => setStep('token')}
      />
      <TokenDialog
        open={step === 'token'}
        onOpenChange={(open) => !open && close()}
        error={error}
        onConfirm={(code) => {
          if (code === PIX_TOKEN_RECUSADO) {
            setError('Token inválido ou expirado. Gere um novo código no aplicativo.')
            return
          }
          close()
          onOk?.()
        }}
      />
    </>
  )
  return { ask, dialogs, busy: step !== 'off' }
}
