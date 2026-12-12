import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Info, LogIn } from 'lucide-react'
import { Button } from '@/components/actions/Button'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { TextField } from '@/components/fields/TextField'
import { PasswordDialog } from '@/components/security/PasswordDialog'
import { TokenDialog } from '@/components/security/TokenDialog'
import { startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { isValidCpf, maskCpf, onlyDigits } from '@/lib/cpf'
import { AuthFrame } from './AuthFrame'

/** Código que a demonstração trata como token errado, para mostrar a mensagem de erro. */
export const DEMO_WRONG_TOKEN = '000000'

type Step = 'cpf' | 'senha' | 'token'

/** Login (E2): CPF, senha no teclado virtual e token. Qualquer dado de teste válido entra. */
export function LoginScreen() {
  const navigate = useNavigate()
  const [cpf, setCpf] = useState('')
  const [cpfError, setCpfError] = useState<string>()
  const [step, setStep] = useState<Step>('cpf')
  const [tokenError, setTokenError] = useState<string>()

  const checkCpf = () => {
    const ok = isValidCpf(cpf)
    setCpfError(ok || onlyDigits(cpf) === '' ? undefined : 'CPF inválido')
    return ok
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!checkCpf()) {
      setCpfError('CPF inválido')
      document.querySelector<HTMLInputElement>('input[name=cpf]')?.focus()
      return
    }
    setStep('senha')
  }

  const confirmToken = (code: string) => {
    if (code === DEMO_WRONG_TOKEN) {
      setTokenError('Token inválido ou expirado. Gere um novo código no aplicativo.')
      return
    }
    startSession(demoUser.id)
    navigate('/entrar/conta', { replace: true })
  }

  return (
    <AuthFrame>
      <div className="flex flex-col gap-7">
        <BrandLogo className="h-12 max-w-48 self-start object-contain" />
        <div className="flex flex-col gap-2">
          <h1 className="text-page-title text-content">Acesse sua conta</h1>
          <p className="text-body text-content-secondary">Internet banking para empresas</p>
        </div>

        <form noValidate onSubmit={submit} className="flex flex-col gap-6">
          <TextField
            name="cpf"
            label="CPF"
            inputMode="numeric"
            autoComplete="username"
            placeholder="000.000.000-00"
            value={cpf}
            error={cpfError}
            onChange={(e) => {
              setCpf(maskCpf(e.target.value))
              setCpfError(undefined)
            }}
            onBlur={checkCpf}
          />
          <Button type="submit" variant="primary" iconEnd={LogIn}>
            Entrar
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 text-detail">
          <Link
            to="/esqueci-a-senha"
            className="text-brand-primary underline-offset-4 hover:underline"
          >
            Esqueci a senha
          </Link>
          <Link to="/montar" className="text-content-secondary underline-offset-4 hover:underline">
            Editar marca
          </Link>
        </div>

        <p className="flex gap-3 rounded-lg bg-surface p-4 text-detail text-content-secondary">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-primary" />
          <span>
            Demonstração: use o CPF <strong className="text-content">{demoUser.cpf}</strong> e
            qualquer senha de 6 dígitos. No token, qualquer código entra, menos 000000.
          </span>
        </p>
      </div>

      <PasswordDialog
        open={step === 'senha'}
        onOpenChange={(open) => !open && setStep('cpf')}
        onConfirm={() => {
          setTokenError(undefined)
          setStep('token')
        }}
      />
      <TokenDialog
        open={step === 'token'}
        onOpenChange={(open) => !open && setStep('cpf')}
        onConfirm={confirmToken}
        error={tokenError}
      />
    </AuthFrame>
  )
}
