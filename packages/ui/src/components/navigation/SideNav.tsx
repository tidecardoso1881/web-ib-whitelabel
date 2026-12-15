import { useContext, useId } from 'react'
import { menuIcons } from '@ib/ui/ui/icons/menuIcons'
import { cn } from '@ib/ui/lib/cn'
import { NavegacaoContext } from './NavegacaoContext'
import { SideNavItem } from './SideNavItem'
import { SideNavToggle } from './SideNavToggle'

/** Itens do menu (sem o botão de abrir, que fica no pé). */
export const sideNavItems = menuIcons.filter((m) => m.id !== 'abrir-menu')

export interface SideNavProps {
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  activeId: string
  onSelect: (id: string) => void
  className?: string
}

/** Menu lateral do portal: lista de épicos e botão de abrir/fechar no pé. */
export function SideNav({
  expanded,
  onExpandedChange,
  activeId,
  onSelect,
  className,
}: SideNavProps) {
  const listId = useId()
  const { previa, recursoLiberado } = useContext(NavegacaoContext)
  const items = previa
    ? previa.areas.flatMap((area) => sideNavItems.filter(({ id }) => id === area))
    : sideNavItems
  return (
    <nav
      aria-label="Menu principal"
      className={cn(
        'flex flex-col gap-2 py-4 transition-[width] duration-(--ib-duration-base)',
        expanded ? 'w-60 px-4' : 'w-18 items-center px-3',
        className,
      )}
    >
      <ul id={listId} className="flex w-full flex-col gap-1">
        {items.map(({ id, label, Icon }) => (
          <li key={id} className={cn(!expanded && 'flex justify-center')}>
            <SideNavItem
              locked={!recursoLiberado(id)}
              icon={Icon}
              label={label}
              expanded={expanded}
              active={activeId === id}
              onClick={() => onSelect(id)}
            />
          </li>
        ))}
      </ul>
      <div className={cn('mt-2', !expanded && 'flex justify-center')}>
        <SideNavToggle
          expanded={expanded}
          controls={listId}
          onToggle={() => onExpandedChange(!expanded)}
        />
      </div>
    </nav>
  )
}
