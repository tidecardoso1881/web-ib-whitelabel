import { useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { CircleCheck } from 'lucide-react'
import { Button } from '@ib/ui/actions/Button'
import { BrandLogo } from '@ib/ui/brand/BrandLogo'
import { TextField } from '@ib/ui/fields/TextField'
import { isValidCpf, maskCpf, onlyDigits } from '@/lib/cpf'
import { AuthFrame } from './AuthFrame'

type Step = 1 | 2 | 3 | 'ok'

const sixDigits = (v: string) => /^\d{6}$/.test(v)

/** Esqueci a senha (H2.4): CPF, código e nova senha. Só demonstração: nada é enviado. */
export function ForgotPassword() {
  const titleId = useId()
  const [step, setStep] = useState<Step>(1)
  const [cpf, setCpf] = useState('')
  const [code, setCode] = useState('')
  const [pass, setPass] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState<string>()

  const next = (e: FormEvent) => {
    e.preventDefault()
    if (step === 1 && !isValidCpf(cpf)) return setError('CPF inválido')
    if (step === 2 && !sixDigits(code)) return setError('O código tem 6 números')
    if (step === 3 && !sixDigits(pass)) return setError('A senha tem 6 números')
    if (step === 3 && pass !== again) return setError('As senhas não são iguais')
    setError(undefined)
    setStep(step === 1 ? 2 : step === 2 ? 3 : 'ok')
  }

  return (
    <AuthFrame>
      <div className="flex flex-col gap-6">
        <BrandLogo className="h-10 max-w-40 self-start object-contain" />
        {step === 'ok' ? (
          <div role="status" className="flex flex-col gap-4">
            <CircleCheck aria-hidden className="size-10 text-success" />
            <h1 className="text-page-title text-content">Senha alterada</h1>
            <p className="text-body text-content-secondary">
              Use a nova senha no próximo acesso. Nesta demonstração, nada foi enviado.
            </p>
            <Link
              to="/entrar"
              className="inline-flex h-control-md items-center justify-center rounded-md bg-brand-fill px-6 text-button text-on-brand"
            >
              Voltar ao login
            </Link>
          </div>
        ) : (
          <form
            aria-labelledby={titleId}
            noValidate
            onSubmit={next}
            className="flex flex-col gap-6"
          >
            <div className="flex flex-col gap-2">
              <h1 id={titleId} className="text-page-title text-content">
                Esqueci a senha
              </h1>
              <p className="text-detail text-content-secondary">Passo {step} de 3</p>
            </div>
            {step === 1 && (
              <TextField
                label="CPF"
                inputMode="numeric"
                autoComplete="username"
                value={cpf}
                error={error}
                onChange={(e) => setCpf(maskCpf(e.target.value))}
                autoFocus
              />
            )}
            {step === 2 && (
              <TextField
                label="Código enviado por SMS"
                hint="Demonstração: digite quaisquer 6 números."
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                error={error}
                onChange={(e) => setCode(onlyDigits(e.target.value))}
                autoFocus
              />
            )}
            {step === 3 && (
              <>
                <TextField
                  label="Nova senha"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  maxLength={6}
                  value={pass}
                  onChange={(e) => setPass(onlyDigits(e.target.value))}
                  autoFocus
                />
                <TextField
                  label="Repita a nova senha"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  maxLength={6}
                  value={again}
                  error={error}
                  onChange={(e) => setAgain(onlyDigits(e.target.value))}
                />
              </>
            )}
            <Button type="submit" variant="primary">
              {step === 3 ? 'Alterar senha' : 'Continuar'}
            </Button>
            <Link
              to="/entrar"
              className="self-start text-detail text-content-secondary underline-offset-4 hover:underline"
            >
              Voltar ao login
            </Link>
          </form>
        )}
      </div>
    </AuthFrame>
  )
}
