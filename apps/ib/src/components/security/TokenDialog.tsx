import { ShieldCheck, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/actions/Button'
import { Modal } from '@/components/overlays/Modal'
import { cn } from '@/lib/cn'
import { useBrand } from '@/theme/BrandContext'

export interface TokenDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (code: string) => void
  /** Quantos números tem o token (padrão 6). */
  length?: number
  title?: string
  /** Mensagem de erro, ex.: "Token inválido ou expirado." */
  error?: string
}

/**
 * Token de autenticação (Figma "Modal - Token"): uma caixa por número. O foco anda sozinho,
 * apagar volta para a caixa anterior e colar o código inteiro preenche todas. O nome do
 * aplicativo vem da marca ativa.
 */
export function TokenDialog({ open, onOpenChange, title, ...rest }: TokenDialogProps) {
  const { brand } = useBrand()
  const app = brand.name.trim() || 'do banco'
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title ?? 'Autenticação'}
      description={`Digite aqui o token disponível no seu aplicativo ${app}`}
      closable={false}
    >
      {open && <TokenFields {...rest} onCancel={() => onOpenChange(false)} />}
    </Modal>
  )
}

function TokenFields({
  onConfirm,
  onCancel,
  length = 6,
  error,
}: Omit<TokenDialogProps, 'open' | 'onOpenChange' | 'title'> & { onCancel: () => void }) {
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(''))
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const code = digits.join('')
  const full = code.length === length

  const fillFrom = (start: number, text: string) => {
    const only = text.replace(/\D/g, '').slice(0, length - start)
    if (!only) return
    setDigits((d) => {
      const next = [...d]
      only.split('').forEach((c, i) => (next[start + i] = c))
      return next
    })
    refs.current[Math.min(start + only.length, length - 1)]?.focus()
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (full) onConfirm(code)
      }}
    >
      <fieldset>
        <legend className="sr-only">Token de {length} números</legend>
        <div className="flex justify-between gap-2">
          {digits.map((value, i) => (
            <input
              key={i}
              ref={(el) => {
                refs.current[i] = el
              }}
              value={value}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              autoFocus={i === 0}
              aria-label={`Número ${i + 1} de ${length}`}
              aria-invalid={error ? true : undefined}
              onFocus={(e) => e.currentTarget.select()}
              onPaste={(e) => {
                e.preventDefault()
                fillFrom(i, e.clipboardData.getData('text'))
              }}
              onChange={(e) => {
                const typed = e.target.value.replace(/\D/g, '')
                if (typed === '') {
                  setDigits((d) => d.map((x, j) => (j === i ? '' : x)))
                } else {
                  // Vários números de uma vez = código colado ou sugerido pelo celular.
                  fillFrom(
                    i,
                    typed.length > 2
                      ? typed
                      : // Caixa já preenchida: fica o número novo, de qualquer lado do antigo.
                        typed.length === 2 && typed[0] !== value
                        ? typed[0]
                        : typed.slice(-1),
                  )
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && value === '' && i > 0) {
                  e.preventDefault()
                  setDigits((d) => d.map((x, j) => (j === i - 1 ? '' : x)))
                  refs.current[i - 1]?.focus()
                } else if (e.key === 'ArrowLeft' && i > 0) {
                  refs.current[i - 1]?.focus()
                } else if (e.key === 'ArrowRight' && i < length - 1) {
                  refs.current[i + 1]?.focus()
                }
              }}
              className={cn(
                'h-16 w-full max-w-14 min-w-0 rounded-lg border bg-transparent text-center text-title text-content tabular-nums outline-none focus-visible:border-brand-primary focus-visible:outline-2 focus-visible:outline-line-focus',
                error ? 'border-danger' : 'border-content',
              )}
            />
          ))}
        </div>
        {error && (
          <p role="alert" className="mt-2 text-detail text-danger">
            {error}
          </p>
        )}
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button type="button" variant="secondary" icon={X} onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" icon={ShieldCheck} disabled={!full}>
          Autenticar
        </Button>
      </div>
    </form>
  )
}
