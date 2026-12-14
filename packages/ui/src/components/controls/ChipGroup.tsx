import { X } from 'lucide-react'
import { ToggleGroup } from 'radix-ui'
import { cn } from '@ib/ui/lib/cn'

export interface ChipOption {
  value: string
  label: string
  disabled?: boolean
}

const chipClass =
  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-pill px-4 text-detail whitespace-nowrap transition-colors duration-(--ib-duration-fast) outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus disabled:cursor-not-allowed disabled:opacity-50'

const offClass = 'bg-surface text-content hover:bg-surface-raised'
const onClass = 'bg-light text-content-on-light light:bg-brand-fill light:text-on-brand'

interface SingleProps {
  label: string
  options: ChipOption[]
  type?: 'single'
  value: string
  onValueChange: (value: string) => void
  className?: string
}

interface MultipleProps {
  label: string
  options: ChipOption[]
  type: 'multiple'
  value: string[]
  onValueChange: (value: string[]) => void
  className?: string
}

/**
 * Chips em pílula (Figma, telas de PIX): escolha rápida entre poucas opções.
 * O escolhido fica branco com texto escuro. Pode ser de escolha única ou várias.
 */
export function ChipGroup(props: SingleProps | MultipleProps) {
  const { label, options, className } = props
  const items = options.map((o) => (
    <ToggleGroup.Item
      key={o.value}
      value={o.value}
      disabled={o.disabled}
      className={cn(
        chipClass,
        offClass,
        'data-[state=on]:bg-light data-[state=on]:text-content-on-light light:data-[state=on]:bg-brand-fill light:data-[state=on]:text-on-brand',
      )}
    >
      {o.label}
    </ToggleGroup.Item>
  ))
  const cls = cn('flex flex-wrap gap-2', className)
  return props.type === 'multiple' ? (
    <ToggleGroup.Root
      type="multiple"
      aria-label={label}
      value={props.value}
      onValueChange={props.onValueChange}
      className={cls}
    >
      {items}
    </ToggleGroup.Root>
  ) : (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={props.value}
      // Um chip de escolha única não fica vazio: clicar no já escolhido não desmarca.
      onValueChange={(v) => v && props.onValueChange(v)}
      className={cls}
    >
      {items}
    </ToggleGroup.Root>
  )
}

/** Chip de filtro aplicado, com botão para remover. */
export function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className={cn(chipClass, onClass, 'pr-1.5')}>
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remover filtro ${label}`}
        className="flex size-5 items-center justify-center rounded-full hover:bg-light-subtle focus-visible:outline-2 focus-visible:outline-line-focus light:hover:bg-brand-primary-hover"
      >
        <X aria-hidden className="size-3.5" />
      </button>
    </span>
  )
}
