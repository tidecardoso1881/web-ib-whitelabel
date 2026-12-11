import { CalendarDays } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useState } from 'react'
import { Field, type FieldBaseProps } from '@/components/fields/Field'
import { lineClasses } from '@/components/fields/fieldUtils'
import { Calendar } from './Calendar'
import { formatDate, maskDate, parseDate } from './dates'

export interface DateFieldProps extends FieldBaseProps {
  value: Date | undefined
  onChange: (date: Date | undefined) => void
  /** Datas permitidas (ex.: não deixar o fim antes do início). */
  min?: Date
  max?: Date
}

/**
 * Campo de data (Figma "Filtro de período": Início e Fim): digita "15082026" e as barras
 * entram sozinhas, ou escolhe no calendário pelo ícone.
 */
export function DateField({
  label,
  hint,
  error,
  size = 'md',
  disabled,
  className,
  value,
  onChange,
  min,
  max,
}: DateFieldProps) {
  const [text, setText] = useState(value ? formatDate(value) : '')
  const [shown, setShown] = useState(value)
  const [open, setOpen] = useState(false)
  // Quando o valor muda por fora (ex.: "Limpar"), o texto acompanha.
  if (value !== shown) {
    setShown(value)
    setText(value ? formatDate(value) : '')
  }
  const typedInvalid = text.length === 10 && !parseDate(text)

  return (
    <Field
      label={label}
      hint={hint ?? 'dd/mm/aaaa'}
      error={error ?? (typedInvalid ? 'Data inválida' : undefined)}
      disabled={disabled}
      className={className}
    >
      {(ids) => (
        <div
          className={lineClasses({
            error: !!error || typedInvalid,
            filled: text !== '',
            size,
          })}
        >
          <input
            id={ids.control}
            inputMode="numeric"
            autoComplete="off"
            placeholder="dd/mm/aaaa"
            disabled={disabled}
            value={text}
            aria-invalid={error || typedInvalid ? true : undefined}
            aria-describedby={ids.describedBy}
            onChange={(e) => {
              const masked = maskDate(e.target.value)
              setText(masked)
              // Data incompleta ou inválida conta como vazia, para não filtrar pela anterior.
              const d = parseDate(masked)
              setShown(d)
              onChange(d)
            }}
            className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-content-muted disabled:cursor-not-allowed"
          />
          <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger
              disabled={disabled}
              aria-label={`Escolher ${label.toLowerCase()} no calendário`}
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              <CalendarDays aria-hidden className="size-5" />
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                align="end"
                sideOffset={8}
                collisionPadding={8}
                className="z-50 shadow-md"
              >
                <Calendar
                  mode="single"
                  selected={value}
                  defaultMonth={value}
                  disabled={[...(min ? [{ before: min }] : []), ...(max ? [{ after: max }] : [])]}
                  onSelect={(d: Date | undefined) => {
                    setShown(d)
                    setText(d ? formatDate(d) : '')
                    onChange(d)
                    setOpen(false)
                  }}
                />
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>
      )}
    </Field>
  )
}
