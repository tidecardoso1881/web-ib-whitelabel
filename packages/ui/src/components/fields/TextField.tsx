import { Eye, EyeOff } from 'lucide-react'
import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'
import { Field, type FieldBaseProps } from './Field'
import { lineClasses } from './fieldUtils'

export interface TextFieldProps
  extends
    FieldBaseProps,
    Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'className' | 'prefix'> {
  /** Texto fixo antes do valor (ex.: "R$"). */
  prefix?: ReactNode
  /** Texto fixo depois do valor (ex.: "% ao dia"). */
  suffix?: ReactNode
}

/** Campo de texto com nome em cima e linha embaixo (Figma "Select", estilo dos campos das telas). */
export function TextField({
  label,
  hint,
  error,
  size = 'md',
  disabled,
  className,
  prefix,
  suffix,
  type = 'text',
  value,
  defaultValue,
  onChange,
  ...rest
}: TextFieldProps) {
  const [inner, setInner] = useState(defaultValue ?? '')
  const [reveal, setReveal] = useState(false)
  const current = value ?? inner
  const isPassword = type === 'password'
  return (
    <Field label={label} hint={hint} error={error} disabled={disabled} className={className}>
      {(ids) => (
        <div className={lineClasses({ error: !!error, filled: String(current) !== '', size })}>
          {prefix && <span className="shrink-0 text-content-secondary">{prefix}</span>}
          <input
            id={ids.control}
            type={isPassword && reveal ? 'text' : type}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={ids.describedBy}
            value={value}
            defaultValue={value === undefined ? defaultValue : undefined}
            onChange={(e) => {
              if (value === undefined) setInner(e.target.value)
              onChange?.(e)
            }}
            className={cn(
              'h-full min-w-0 flex-1 bg-transparent text-content outline-none placeholder:text-content-muted disabled:cursor-not-allowed',
            )}
            {...rest}
          />
          {suffix && <span className="shrink-0 text-content-secondary">{suffix}</span>}
          {isPassword && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => setReveal((r) => !r)}
              aria-label={reveal ? 'Esconder senha' : 'Mostrar senha'}
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-content-secondary hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              {reveal ? (
                <EyeOff aria-hidden className="size-5" />
              ) : (
                <Eye aria-hidden className="size-5" />
              )}
            </button>
          )}
        </div>
      )}
    </Field>
  )
}
