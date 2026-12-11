import { ChevronDown } from 'lucide-react'
import { Accordion as R } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface AccordionSection {
  value: string
  title: string
  content: ReactNode
  disabled?: boolean
}

interface CommonProps {
  sections: AccordionSection[]
  className?: string
}

type AccordionProps = CommonProps &
  (
    | { type: 'single'; defaultValue?: string; value?: string; onValueChange?: (v: string) => void }
    | {
        type: 'multiple'
        defaultValue?: string[]
        value?: string[]
        onValueChange?: (v: string[]) => void
      }
  )

/**
 * Sanfona (Figma "Filtros com seções fechadas"): títulos em linhas separadas por um traço,
 * com a seta à direita; clicar abre o conteúdo logo abaixo. `single` deixa uma seção
 * aberta por vez; `multiple`, várias. Setas do teclado andam entre os títulos.
 */
export function Accordion({ sections, className, ...props }: AccordionProps) {
  const items = sections.map((s) => (
    <R.Item
      key={s.value}
      value={s.value}
      disabled={s.disabled}
      className="border-b border-line-subtle data-disabled:opacity-50"
    >
      <R.Header>
        <R.Trigger className="group/acc flex w-full items-center gap-3 px-2.5 py-3.5 text-left text-subtitle font-medium text-content outline-none hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-line-focus disabled:cursor-not-allowed">
          <span className="flex-1">{s.title}</span>
          <ChevronDown
            aria-hidden
            className="size-4 shrink-0 transition-transform duration-(--ib-duration-fast) group-data-[state=open]/acc:rotate-180"
          />
        </R.Trigger>
      </R.Header>
      <R.Content className="px-2.5 pb-4">{s.content}</R.Content>
    </R.Item>
  ))
  const cls = cn('flex w-full flex-col', className)
  return props.type === 'single' ? (
    <R.Root
      type="single"
      collapsible
      defaultValue={props.defaultValue}
      value={props.value}
      onValueChange={props.onValueChange}
      className={cls}
    >
      {items}
    </R.Root>
  ) : (
    <R.Root
      type="multiple"
      defaultValue={props.defaultValue}
      value={props.value}
      onValueChange={props.onValueChange}
      className={cls}
    >
      {items}
    </R.Root>
  )
}
