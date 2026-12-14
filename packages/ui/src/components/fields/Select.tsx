import { Check, ChevronDown } from 'lucide-react'
import { Select as R } from 'radix-ui'
import { useState } from 'react'
import { cn } from '@ib/ui/lib/cn'
import { Field, type FieldBaseProps } from './Field'
import { lineClasses } from './fieldUtils'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends FieldBaseProps {
  options: SelectOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  name?: string
  required?: boolean
}

/** Lista branca de opções sobre o fundo escuro, como o "select dropdown" do Figma. */
export const listPanelClass =
  'z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-md bg-light text-content-on-light shadow-md'

export const optionClass =
  'flex min-h-10 cursor-pointer items-center justify-between gap-3 px-3 py-2 text-body outline-none select-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-light-subtle data-[state=checked]:font-bold'

/** Campo de escolha única (Figma "Select"): nome em cima, linha embaixo e lista branca. */
export function Select({
  label,
  hint,
  error,
  size = 'md',
  disabled,
  className,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Selecione',
  name,
  required,
}: SelectProps) {
  const [inner, setInner] = useState(defaultValue ?? '')
  const filled = (value ?? inner) !== ''
  return (
    <Field label={label} hint={hint} error={error} disabled={disabled} className={className}>
      {(ids) => (
        <R.Root
          value={value}
          defaultValue={defaultValue}
          onValueChange={(v) => {
            setInner(v)
            onValueChange?.(v)
          }}
          disabled={disabled}
          name={name}
          required={required}
        >
          <R.Trigger
            id={ids.control}
            aria-invalid={error ? true : undefined}
            aria-describedby={ids.describedBy}
            className={cn(
              lineClasses({ error: !!error, filled, size }),
              'group/trigger justify-between text-left outline-none focus-visible:border-brand-primary disabled:cursor-not-allowed data-placeholder:text-content-muted data-[state=open]:border-brand-primary',
            )}
          >
            <span className="min-w-0 truncate">
              <R.Value placeholder={placeholder} />
            </span>
            <R.Icon asChild>
              <ChevronDown
                aria-hidden
                className={cn(
                  'size-4 shrink-0 transition-transform duration-(--ib-duration-fast) group-data-[state=open]/trigger:rotate-180',
                  error
                    ? 'text-content-danger'
                    : 'group-data-[state=open]/trigger:text-brand-primary',
                )}
              />
            </R.Icon>
          </R.Trigger>
          <R.Portal>
            <R.Content position="popper" sideOffset={4} className={listPanelClass}>
              <R.Viewport className="py-1">
                {options.map((o) => (
                  <R.Item
                    key={o.value}
                    value={o.value}
                    disabled={o.disabled}
                    className={optionClass}
                  >
                    <R.ItemText>{o.label}</R.ItemText>
                    <R.ItemIndicator>
                      <Check aria-hidden className="size-4" />
                    </R.ItemIndicator>
                  </R.Item>
                ))}
              </R.Viewport>
            </R.Content>
          </R.Portal>
        </R.Root>
      )}
    </Field>
  )
}
