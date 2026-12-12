import { useState } from 'react'
import { menuIcons } from '@/components/ui/icons/menuIcons'
import { Demo, StateGrid } from '@/features/catalog/Showcase'
import type { CatalogEntry } from '@/features/catalog/types'
import { SideNav, sideNavItems } from './SideNav'
import { SideNavItem } from './SideNavItem'
import { SideNavToggle } from './SideNavToggle'
import { Button } from '@/components/actions/Button'
import { PageHeader } from './PageHeader'

const cobranca = menuIcons.find((m) => m.id === 'cobranca')!

function LiveSideNav() {
  const [expanded, setExpanded] = useState(false)
  const [active, setActive] = useState('home')
  const current = sideNavItems.find((i) => i.id === active)
  const CurrentIcon = current?.Icon
  return (
    <div className="flex w-full overflow-hidden rounded-lg bg-app shadow-card">
      <SideNav
        expanded={expanded}
        onExpandedChange={setExpanded}
        activeId={active}
        onSelect={setActive}
        className="shrink-0 border-r border-line-subtle"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-6 p-8">
        <div className="flex items-center gap-3">
          {CurrentIcon && <CurrentIcon aria-hidden className="size-6 text-brand-primary" />}
          <p className="text-section-title text-content">{current?.label}</p>
        </div>
        <ul className="flex flex-col gap-2 text-detail text-content-secondary">
          <li>Clique num item do menu para trocar de página.</li>
          <li>O botão redondo no pé do menu abre e fecha os nomes.</li>
          <li>Com o menu recolhido, passe o mouse ou use Tab para ver o nome de cada item.</li>
        </ul>
        <div aria-hidden className="mt-auto grid grid-cols-3 gap-4">
          <div className="h-20 rounded-md bg-surface" />
          <div className="h-20 rounded-md bg-surface" />
          <div className="h-20 rounded-md bg-surface" />
        </div>
      </div>
    </div>
  )
}

const entries: CatalogEntry[] = [
  {
    id: 'menu-lateral',
    name: 'Menu lateral',
    group: 'navegacao',
    order: 1,
    description:
      'Navegação principal do portal, com um item por épico. Fica recolhido (só ícones) e abre para mostrar os nomes.',
    usage: [
      'Sempre um item selecionado: a página em que a pessoa está.',
      'Recolhido, o nome aparece num balão ao passar o mouse ou ao chegar pelo teclado.',
    ],
    figma: ['menu-icones', 'menu-lateral'],
    render: () => (
      <Demo title="Funcionando: experimente" wide>
        <LiveSideNav />
      </Demo>
    ),
  },
  {
    id: 'item-menu-lateral',
    name: 'Item do menu lateral',
    group: 'navegacao',
    order: 2,
    description:
      'Cada item do menu, com os 6 estados dos componentes "Menu - <épico>" do Figma, e o botão de abrir e fechar.',
    figma: ['menu-itens-1', 'menu-itens-2'],
    render: () => (
      <>
        <StateGrid
          title="Estados (exemplo: Cobrança)"
          states={['Normal', 'Passar o mouse', 'Selecionado']}
          rows={[
            {
              label: 'Recolhido',
              cells: [
                <SideNavItem key="n" icon={cobranca.Icon} label={cobranca.label} />,
                <div key="h" className="w-40">
                  <SideNavItem icon={cobranca.Icon} label={cobranca.label} preview="hover" />
                </div>,
                <SideNavItem key="a" icon={cobranca.Icon} label={cobranca.label} active />,
              ],
            },
            {
              label: 'Aberto',
              cells: [
                <div key="n" className="w-44">
                  <SideNavItem icon={cobranca.Icon} label={cobranca.label} expanded />
                </div>,
                <div key="h" className="w-44">
                  <SideNavItem
                    icon={cobranca.Icon}
                    label={cobranca.label}
                    expanded
                    preview="hover"
                  />
                </div>,
                <div key="a" className="w-44">
                  <SideNavItem icon={cobranca.Icon} label={cobranca.label} expanded active />
                </div>,
              ],
            },
          ]}
        />
        <Demo title="Abrir e fechar menu">
          <SideNavToggle expanded={false} />
          <div className="w-28">
            <SideNavToggle expanded={false} preview="hover" />
          </div>
          <SideNavToggle expanded />
          <div className="w-28">
            <SideNavToggle expanded preview="hover" />
          </div>
        </Demo>
        <Demo title="Todos os itens, aberto">
          <ul className="grid w-full grid-cols-2 gap-1">
            {sideNavItems.map(({ id, label, Icon }) => (
              <li key={id}>
                <SideNavItem icon={Icon} label={label} expanded />
              </li>
            ))}
          </ul>
        </Demo>
      </>
    ),
  },
  {
    id: 'cabecalho-de-pagina',
    name: 'Cabeçalho de página e trilha',
    group: 'navegacao',
    order: 10,
    description:
      'Topo padrão de toda tela do banco: trilha de navegação (Início > Área > Tela), título, uma linha dizendo para que serve a tela, ações à direita e Ajuda no canto. A tela atual na trilha não é link e o leitor de tela ouve "página atual".',
    render: () => (
      <Demo title="Comprovante aberto a partir do Extrato" wide>
        <PageHeader
          className="w-full"
          crumbs={[
            { label: 'Início', to: '/componentes' },
            { label: 'Extrato', to: '/componentes' },
            { label: 'Comprovante' },
          ]}
          title="Comprovante"
          subtitle="Os dados da transação, prontos para conferir com quem recebeu ou pagou."
          helpTo="/componentes"
          actions={<Button size="sm">Baixar comprovante</Button>}
        />
      </Demo>
    ),
  },
]

export default entries
