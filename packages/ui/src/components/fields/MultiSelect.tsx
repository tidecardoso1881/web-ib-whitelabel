import { Check, ChevronDown } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useId, useState } from 'react'
import { cn } from '@ib/ui/lib/cn'
import { Field, type FieldBaseProps } from './Field'
import { lineClasses, summary } from './fieldUtils'
import type { SelectOption } from './Select'

export interface MultiSelectProps extends FieldBaseProps {
  options: SelectOption[]
  value: string[]
  onValueChange: (value: string[]) => void
  placeholder?: string
}

/**
 * Campo de várias escolhas: mesma moldura do Select, lista branca com marcação
 * em cada item. Teclado: setas andam, Espaço ou Enter marcam, Esc fecha.
 */
export function MultiSelect({
  label,
  hint,
  error,
  size = 'md',
  disabled,
  className,
  options,
  value,
  onValueChange,
  placeholder = 'Selecione',
}: MultiSelectProps) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const toggle = (v: string) =>
    onValueChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])
  const optionId = (i: number) => `${listId}-op-${i}`

  return (
    <Field label={label} hint={hint} error={error} disabled={disabled} className={className}>
      {(ids) => (
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger
            id={ids.control}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={ids.describedBy}
            className={cn(
              lineClasses({ error: !!error, filled: value.length > 0, size }),
              'group/trigger justify-between text-left outline-none focus-visible:border-brand-primary disabled:cursor-not-allowed data-[state=open]:border-brand-primary',
              value.length === 0 && 'text-content-muted',
            )}
          >
            <span className="min-w-0 truncate">{summary(options, value, placeholder)}</span>
            <ChevronDown
              aria-hidden
              className={cn(
                'size-4 shrink-0 text-content transition-transform duration-(--ib-duration-fast) group-data-[state=open]/trigger:rotate-180',
                error
                  ? 'text-content-danger'
                  : 'group-data-[state=open]/trigger:text-brand-primary',
              )}
            />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={4}
              onOpenAutoFocus={(e) => {
                e.preventDefault()
                document.getElementById(listId)?.focus()
              }}
              className="z-50 max-h-(--radix-popover-content-available-height) min-w-(--radix-popover-trigger-width) overflow-y-auto rounded-md bg-light py-1 text-content-on-light shadow-md"
            >
              <ul
                id={listId}
                role="listbox"
                aria-multiselectable
                aria-labelledby={ids.label}
                tabIndex={0}
                aria-activedescendant={optionId(active)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setActive((i) => Math.min(i + 1, options.length - 1))
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setActive((i) => Math.max(i - 1, 0))
                  } else if ((e.key === ' ' || e.key === 'Enter') && options[active]) {
                    e.preventDefault()
                    if (!options[active].disabled) toggle(options[active].value)
                  }
                }}
                className="outline-none focus-visible:ring-2 focus-visible:ring-line-focus focus-visible:ring-inset"
              >
                {options.map((o, i) => {
                  const on = value.includes(o.value)
                  return (
                    <li
                      key={o.value}
                      id={optionId(i)}
                      role="option"
                      aria-selected={on}
                      aria-disabled={o.disabled || undefined}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => !o.disabled && toggle(o.value)}
                      className={cn(
                        'flex min-h-10 cursor-pointer items-center gap-3 px-3 py-2 text-body select-none',
                        i === active && 'bg-light-subtle',
                        o.disabled && 'cursor-not-allowed opacity-50',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'flex size-4.5 shrink-0 items-center justify-center rounded-xs border',
                          on
                            ? 'border-brand-strong bg-brand-strong text-on-action'
                            : 'border-content-on-light-secondary',
                        )}
                      >
                        {on && <Check className="size-3.5" strokeWidth={3} />}
                      </span>
                      {o.label}
                    </li>
                  )
                })}
              </ul>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
    </Field>
  )
}
