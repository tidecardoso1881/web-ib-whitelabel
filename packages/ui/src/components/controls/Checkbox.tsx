import { Check, Minus } from 'lucide-react'
import { Checkbox as R } from 'radix-ui'
import { useId, type ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'

export interface CheckboxProps {
  label: ReactNode
  /** Texto de apoio embaixo do nome. */
  description?: ReactNode
  checked?: boolean | 'indeterminate'
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  name?: string
  value?: string
  className?: string
  /** Esconde o nome na tela (continua para o leitor de tela), ex.: caixas das linhas de tabela. */
  hideLabel?: boolean
}

/**
 * Caixa de marcação (Figma "Checkbox"): vazia com contorno claro, marcada fica branca
 * com o visto na cor da marca. Aceita o estado "alguns marcados" para o "Selecionar tudo".
 */
export function Checkbox({
  label,
  description,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  name,
  value,
  className,
  hideLabel = false,
}: CheckboxProps) {
  const id = useId()
  return (
    <div className={cn('group/check flex items-start gap-3', disabled && 'opacity-50', className)}>
      <R.Root
        id={id}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={(c) => onCheckedChange?.(c === true)}
        disabled={disabled}
        name={name}
        value={value}
        aria-describedby={description ? `${id}-desc` : undefined}
        className="peer mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-xs border border-content-muted text-brand-strong transition-colors duration-(--ib-duration-fast) outline-none group-hover/check:border-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus disabled:cursor-not-allowed data-[state=checked]:border-light data-[state=checked]:bg-light data-[state=indeterminate]:border-light data-[state=indeterminate]:bg-light light:data-[state=checked]:border-brand-fill light:data-[state=checked]:bg-brand-fill light:data-[state=checked]:text-on-brand light:data-[state=indeterminate]:border-brand-fill light:data-[state=indeterminate]:bg-brand-fill light:data-[state=indeterminate]:text-on-brand"
      >
        <R.Indicator>
          {checked === 'indeterminate' ? (
            <Minus aria-hidden className="size-3.5" strokeWidth={3} />
          ) : (
            <Check aria-hidden className="size-3.5" strokeWidth={3} />
          )}
        </R.Indicator>
      </R.Root>
      <span className={cn('flex min-w-0 flex-col gap-0.5', hideLabel && 'sr-only')}>
        <label
          htmlFor={id}
          className="cursor-pointer text-body text-content peer-disabled:cursor-not-allowed"
        >
          {label}
        </label>
        {description && (
          <span id={`${id}-desc`} className="text-detail text-content-muted">
            {description}
          </span>
        )}
      </span>
    </div>
  )
}
