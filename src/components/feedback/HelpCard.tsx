import { ChevronDown, CircleHelp } from 'lucide-react'
import { Collapsible } from 'radix-ui'
import { useState, type ReactNode } from 'react'

/**
 * Cartão "Ficou com alguma dúvida?" (Figma "Dúvida"): fechado mostra só a pergunta;
 * aberto mostra a explicação de como a tela funciona.
 */
export function HelpCard({
  title = 'Ficou com alguma dúvida?',
  children,
  defaultOpen = false,
}: {
  title?: string
  children: ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Collapsible.Root
      open={open}
      onOpenChange={setOpen}
      className="flex w-full max-w-sm flex-col rounded-lg bg-surface"
    >
      <Collapsible.Trigger className="group/help flex items-center gap-3 rounded-lg px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-line-focus">
        <CircleHelp aria-hidden className="size-6 shrink-0 text-brand-primary" />
        <span className="flex-1 text-subtitle text-content">{title}</span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-content-secondary transition-transform duration-(--ib-duration-fast) group-data-[state=open]/help:rotate-180"
        />
      </Collapsible.Trigger>
      <Collapsible.Content className="px-5 pb-5 text-detail text-content-secondary">
        {children}
      </Collapsible.Content>
    </Collapsible.Root>
  )
}
