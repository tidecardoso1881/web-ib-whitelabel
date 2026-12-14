import { EllipsisVertical, type LucideIcon } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { cn } from '@ib/ui/lib/cn'
import { menuItemClass, menuPanelClass } from './overlayStyles'

export interface MenuAction {
  label: string
  icon?: LucideIcon
  onSelect: () => void
  disabled?: boolean
  /** Separa este item dos de cima com uma linha. */
  separated?: boolean
}

/**
 * Menu "Mais ações" (Figma: três pontos no fim da linha da tabela). Lista branca de
 * ações; setas andam, Enter escolhe, Esc fecha e devolve o foco aos três pontos.
 */
export function ActionsMenu({
  label,
  actions,
  align = 'end',
}: {
  /** Nome do botão para o leitor de tela, ex.: "Mais ações do boleto 00123". */
  label: string
  actions: MenuAction[]
  align?: 'start' | 'end'
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={label}
        className="flex size-8 items-center justify-center rounded-md text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus data-[state=open]:bg-surface-raised"
      >
        <EllipsisVertical aria-hidden className="size-5" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align={align} sideOffset={4} className={menuPanelClass}>
          {actions.map((a) => {
            const Icon = a.icon
            return (
              <div key={a.label}>
                {a.separated && <DropdownMenu.Separator className="my-1 h-px bg-line-light" />}
                <DropdownMenu.Item
                  disabled={a.disabled}
                  onSelect={a.onSelect}
                  className={cn(menuItemClass)}
                >
                  {Icon && <Icon aria-hidden className="size-4.5 shrink-0" />}
                  {a.label}
                </DropdownMenu.Item>
              </div>
            )
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
