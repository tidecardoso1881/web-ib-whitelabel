import { Search, X } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { cn } from '@ib/ui/lib/cn'
import { Field, type FieldBaseProps } from './Field'
import { lineClasses } from './fieldUtils'
import type { SelectOption } from './Select'

export interface ComboboxProps extends FieldBaseProps {
  options: SelectOption[]
  /** Valor escolhido (o value da opção), ou vazio. */
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  /** Texto quando nada combina com a busca. */
  emptyText?: string
}

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * Campo que busca enquanto a pessoa digita e mostra as sugestões numa lista branca
 * (Figma "Busca 2"). Teclado: setas escolhem, Enter confirma, Esc fecha.
 */
export function Combobox({
  label,
  hint,
  error,
  size = 'md',
  disabled,
  className,
  options,
  value,
  onValueChange,
  placeholder = 'Buscar',
  emptyText = 'Nada encontrado',
}: ComboboxProps) {
  const listId = useId()
  const selected = options.find((o) => o.value === value)
  const [query, setQuery] = useState(selected?.label ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const matches = useMemo(() => {
    const q = normalize(query.trim())
    if (!q || q === normalize(selected?.label ?? '')) return options
    return options.filter((o) => normalize(o.label).includes(q))
  }, [options, query, selected])

  const choose = (o: SelectOption) => {
    if (o.disabled) return
    onValueChange(o.value)
    setQuery(o.label)
    setOpen(false)
  }

  const optionId = (i: number) => `${listId}-op-${i}`
  const showList = open && !disabled

  return (
    <Field label={label} hint={hint} error={error} disabled={disabled} className={className}>
      {(ids) => (
        <div className="relative">
          <div className={lineClasses({ error: !!error, filled: !!selected, size })}>
            <input
              id={ids.control}
              role="combobox"
              aria-expanded={showList}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={showList && matches[active] ? optionId(active) : undefined}
              aria-invalid={error ? true : undefined}
              aria-describedby={ids.describedBy}
              autoComplete="off"
              disabled={disabled}
              value={query}
              placeholder={placeholder}
              onChange={(e) => {
                setQuery(e.target.value)
                setActive(0)
                setOpen(true)
                if (value) onValueChange('')
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  setOpen(true)
                  setActive((i) => Math.min(i + 1, matches.length - 1))
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setActive((i) => Math.max(i - 1, 0))
                } else if (e.key === 'Enter' && showList && matches[active]) {
                  e.preventDefault()
                  choose(matches[active])
                } else if (e.key === 'Escape') {
                  setOpen(false)
                }
              }}
              className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-content-muted disabled:cursor-not-allowed"
            />
            {query ? (
              <button
                type="button"
                aria-label="Limpar"
                disabled={disabled}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQuery('')
                  onValueChange('')
                  setOpen(true)
                }}
                className="flex size-6 shrink-0 items-center justify-center rounded-full hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
              >
                <X aria-hidden className="size-4" />
              </button>
            ) : (
              <Search aria-hidden className="size-5 shrink-0" />
            )}
          </div>
          <ul
            id={listId}
            role="listbox"
            aria-labelledby={ids.label}
            hidden={!showList}
            className="absolute top-full right-0 left-0 z-50 mt-1 max-h-64 overflow-y-auto rounded-md bg-light py-1 text-content-on-light shadow-md"
          >
            {matches.length === 0 ? (
              <li
                role="presentation"
                className="px-3 py-2 text-body text-content-on-light-secondary"
              >
                {emptyText}
              </li>
            ) : (
              matches.map((o, i) => (
                <li
                  key={o.value}
                  id={optionId(i)}
                  role="option"
                  aria-selected={o.value === value}
                  aria-disabled={o.disabled || undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(o)}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-center px-3 py-2 text-body',
                    i === active && 'bg-light-subtle',
                    o.value === value && 'font-bold',
                    o.disabled && 'cursor-not-allowed opacity-50',
                  )}
                >
                  {o.label}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </Field>
  )
}
