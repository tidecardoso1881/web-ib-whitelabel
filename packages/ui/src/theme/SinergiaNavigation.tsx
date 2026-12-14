import { NavLink } from 'react-router'

const pages = [
  { label: 'Componentes', to: '/componentes' },
  { label: 'Tokens e marca', to: '/tema' },
  { label: 'Início', to: '/' },
]

export function SinergiaNavigation() {
  return (
    <nav aria-label="Design system" className="flex flex-wrap gap-x-4 gap-y-2 text-detail">
      {pages.map(({ label, to }) => (
        <NavLink
          key={to}
          to={to}
          reloadDocument={to === '/'}
          end
          className="text-brand-primary underline aria-[current=page]:font-bold"
        >
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
