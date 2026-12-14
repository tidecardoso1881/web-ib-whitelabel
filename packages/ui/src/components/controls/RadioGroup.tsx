import { RadioGroup as R } from 'radix-ui'
import { useId } from 'react'
import { cn } from '@ib/ui/lib/cn'

export interface RadioOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface RadioGroupProps {
  /** Pergunta do grupo, lida pelo leitor de tela e mostrada em cima. */
  label: string
  /** Esconde o título na tela (continua para o leitor de tela), ex.: dentro de uma sanfona com o mesmo nome. */
  hideLabel?: boolean
  options: RadioOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  orientation?: 'vertical' | 'horizontal'
  disabled?: boolean
  name?: string
  className?: string
}

/**
 * Escolha única entre poucas opções visíveis (Figma "Radio Button"): anel claro,
 * e o escolhido ganha o ponto na cor da marca. Setas do teclado trocam a opção.
 */
export function RadioGroup({
  label,
  hideLabel = false,
  options,
  value,
  defaultValue,
  onValueChange,
  orientation = 'vertical',
  disabled,
  name,
  className,
}: RadioGroupProps) {
  const id = useId()
  return (
    <div className={cn('flex flex-col gap-3', disabled && 'opacity-50', className)}>
      <span id={`${id}-nome`} className={cn('text-subtitle text-content', hideLabel && 'sr-only')}>
        {label}
      </span>
      <R.Root
        aria-labelledby={`${id}-nome`}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        orientation={orientation}
        disabled={disabled}
        name={name}
        className={cn(
          'flex gap-x-8 gap-y-3',
          orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap',
        )}
      >
        {options.map((o) => {
          const itemId = `${id}-${o.value}`
          return (
            <div
              key={o.value}
              className={cn('group/radio flex items-start gap-3', o.disabled && 'opacity-50')}
            >
              <R.Item
                id={itemId}
                value={o.value}
                disabled={o.disabled}
                aria-describedby={o.description ? `${itemId}-desc` : undefined}
                className="peer flex size-5 shrink-0 items-center justify-center rounded-full border border-content-muted transition-colors duration-(--ib-duration-fast) outline-none group-hover/radio:border-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus disabled:cursor-not-allowed data-[state=checked]:border-content"
              >
                <R.Indicator className="size-2.5 rounded-full bg-brand-primary" />
              </R.Item>
              <span className="flex min-w-0 flex-col gap-0.5">
                <label
                  htmlFor={itemId}
                  className="cursor-pointer text-body text-content peer-disabled:cursor-not-allowed"
                >
                  {o.label}
                </label>
                {o.description && (
                  <span id={`${itemId}-desc`} className="text-detail text-content-muted">
                    {o.description}
                  </span>
                )}
              </span>
            </div>
          )
        })}
      </R.Root>
    </div>
  )
}
