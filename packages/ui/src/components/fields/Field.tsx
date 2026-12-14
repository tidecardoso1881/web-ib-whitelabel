import { CircleAlert } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'

export type FieldSize = 'md' | 'sm'

export interface FieldBaseProps {
  /** Nome do campo, sempre visível acima dele. */
  label: string
  /** Texto de ajuda abaixo do campo. */
  hint?: string
  /** Mensagem de erro. Quando existe, o campo fica vermelho e o leitor de tela avisa. */
  error?: string
  /** md: 40 px (padrão). sm: 32 px, para filtros e tabelas. */
  size?: FieldSize
  disabled?: boolean
  className?: string
}

export interface FieldIds {
  control: string
  label: string
  describedBy: string | undefined
}

/**
 * Moldura comum dos campos, como o "Select" do Figma: nome em cima, linha embaixo.
 * A linha fica clara quando há valor, na cor da marca com foco e vermelha com erro.
 */
export function Field({
  label,
  hint,
  error,
  disabled,
  className,
  children,
}: FieldBaseProps & { children: (ids: FieldIds) => ReactNode }) {
  const id = useId()
  const ids: FieldIds = {
    control: `${id}-campo`,
    label: `${id}-nome`,
    describedBy:
      [error && `${id}-erro`, hint && `${id}-ajuda`].filter(Boolean).join(' ') || undefined,
  }
  return (
    <div
      className={cn(
        'group/field flex min-w-0 flex-col gap-1.5',
        disabled && 'opacity-50',
        className,
      )}
      data-invalid={error ? '' : undefined}
    >
      <label
        id={ids.label}
        htmlFor={ids.control}
        className={cn(
          'text-subtitle transition-colors duration-(--ib-duration-fast)',
          error
            ? 'text-content-danger'
            : 'text-content group-focus-within/field:text-brand-primary group-has-[[data-state=open]]/field:text-brand-primary',
        )}
      >
        {label}
      </label>
      {children(ids)}
      {error && (
        <p id={`${id}-erro`} className="flex items-center gap-1 text-caption text-content-danger">
          <CircleAlert aria-hidden className="size-3.5 shrink-0" />
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-ajuda`} className="text-caption text-content-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
