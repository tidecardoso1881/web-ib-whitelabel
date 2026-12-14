import { Popover } from 'radix-ui'
import { useState, type ReactElement } from 'react'
import { RadioGroup, type RadioOption } from '@/components/controls/RadioGroup'
import { Button } from '@/components/actions/Button'
import { cn } from '@/lib/cn'
import { panelClass } from './overlayStyles'

/**
 * Popup de escolha junto ao botão (Figma "Popup - Baixar ou Enviar"): título na cor da
 * marca, opções e um botão para seguir. Fecha com Esc ou clicando fora.
 */
export function ChoicePopover({
  title,
  options,
  confirmLabel = 'Continuar',
  onConfirm,
  children,
}: {
  title: string
  options: RadioOption[]
  confirmLabel?: string
  onConfirm: (value: string) => void
  /** O botão que abre o popup. */
  children: ReactElement
}) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(options[0]?.value ?? '')
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className={cn('z-50 flex w-80 flex-col gap-8 rounded-lg p-8 outline-none', panelClass)}
        >
          <RadioGroup
            label={title}
            options={options}
            value={value}
            onValueChange={setValue}
            className="[&>span:first-child]:text-brand-primary"
          />
          <Button
            onClick={() => {
              onConfirm(value)
              setOpen(false)
            }}
          >
            {confirmLabel}
          </Button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
