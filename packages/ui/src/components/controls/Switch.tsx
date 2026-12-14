import { Switch as R } from 'radix-ui'
import { useId, type ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'

export interface SwitchProps {
  label: ReactNode
  description?: ReactNode
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  /** Nome à esquerda (padrão) ou à direita da chave. */
  labelSide?: 'left' | 'right'
  className?: string
}

/**
 * Chave liga e desliga (Figma "switch button"): trilho de contorno, bolinha clara
 * desligada e bolinha da marca ligada. Vale na hora, sem botão de salvar.
 */
export function Switch({
  label,
  description,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  labelSide = 'left',
  className,
}: SwitchProps) {
  const id = useId()
  return (
    <div
      className={cn(
        'group/switch flex items-center justify-between gap-4',
        labelSide === 'right' && 'flex-row-reverse justify-end',
        disabled && 'opacity-50',
        className,
      )}
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <label htmlFor={id} className="cursor-pointer text-body text-content">
          {label}
        </label>
        {description && (
          <span id={`${id}-desc`} className="text-detail text-content-muted">
            {description}
          </span>
        )}
      </span>
      <R.Root
        id={id}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-describedby={description ? `${id}-desc` : undefined}
        className="relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full border-2 border-content-muted transition-colors duration-(--ib-duration-fast) outline-none group-hover/switch:border-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus disabled:cursor-not-allowed data-[state=checked]:border-content"
      >
        <R.Thumb className="block size-3 translate-x-1 rounded-full bg-content-muted transition-transform duration-(--ib-duration-fast) data-[state=checked]:translate-x-5 data-[state=checked]:bg-brand-primary motion-reduce:transition-none" />
      </R.Root>
    </div>
  )
}
