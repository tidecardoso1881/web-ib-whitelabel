import { cn } from '@ib/ui/lib/cn'
import { useBrand } from './BrandContext'

const options = [
  { value: 'dark', label: 'Escuro' },
  { value: 'light', label: 'Claro' },
] as const

export function SinergiaThemeControl() {
  const { theme, setThemePreference } = useBrand()

  return (
    <div role="group" aria-label="Tema" className="flex gap-1">
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          onClick={() => setThemePreference(value)}
          className={cn(
            'h-control-sm rounded-md px-3 text-detail',
            theme === value
              ? 'bg-brand-fill text-on-brand'
              : 'border border-line-subtle text-content-secondary hover:bg-surface-raised',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
