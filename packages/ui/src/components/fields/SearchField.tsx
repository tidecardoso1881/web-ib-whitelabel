import { Search, X } from 'lucide-react'
import { useRef, useState, type InputHTMLAttributes } from 'react'
import { cn } from '@ib/ui/lib/cn'

export interface SearchFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'value' | 'onChange' | 'type'
> {
  /** Nome para o leitor de tela (a busca não mostra nome visível, como no Figma). */
  label: string
  value: string
  onValueChange: (value: string) => void
  /** Começa como um círculo com a lupa e abre ao clicar (Figma "Busca - header"). */
  collapsible?: boolean
}

/** Busca em pílula, com lupa e botão de limpar (Figma "Busca" e "Busca - header"). */
export function SearchField({
  label,
  value,
  onValueChange,
  collapsible = false,
  placeholder = 'Buscar',
  className,
  onBlur,
  ...rest
}: SearchFieldProps) {
  const [open, setOpen] = useState(!collapsible)
  const input = useRef<HTMLInputElement>(null)

  if (!open) {
    return (
      <button
        type="button"
        aria-label={label}
        onClick={() => {
          setOpen(true)
          requestAnimationFrame(() => input.current?.focus())
        }}
        className={cn(
          'flex size-12 shrink-0 items-center justify-center rounded-full bg-surface text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus',
          className,
        )}
      >
        <Search aria-hidden className="size-6" />
      </button>
    )
  }

  return (
    <div
      role="search"
      className={cn(
        'flex h-12 min-w-0 items-center gap-2 rounded-pill bg-surface-raised pr-3 pl-5 text-input text-content focus-within:outline-2 focus-within:outline-line-focus',
        className,
      )}
    >
      <input
        ref={input}
        type="search"
        aria-label={label}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault()
            onValueChange('')
          }
        }}
        onBlur={(e) => {
          if (collapsible && !value) setOpen(false)
          onBlur?.(e)
        }}
        className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-content [&::-webkit-search-cancel-button]:appearance-none"
        {...rest}
      />
      <Search aria-hidden className="size-5 shrink-0" />
      {value && (
        <button
          type="button"
          aria-label="Limpar busca"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onValueChange('')
            input.current?.focus()
          }}
          className="flex size-6 shrink-0 items-center justify-center rounded-full hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  )
}
