import { menuIcons, type MenuIcon } from '@/components/ui/icons/menuIcons'

export interface PortalArea {
  id: string
  label: string
  Icon: MenuIcon
  /** A área já foi construída. Cada épico novo muda para true e registra a sua rota. */
  ready: boolean
}

const READY = new Set(['home', 'pix'])

/** Áreas do menu lateral, na ordem do Figma. */
export const portalAreas: PortalArea[] = menuIcons
  .filter((m) => m.id !== 'abrir-menu')
  .map(({ id, label, Icon }) => ({ id, label, Icon, ready: READY.has(id) }))

export const findArea = (id: string | undefined) => portalAreas.find((a) => a.id === id) ?? null

/** Endereço da área: as prontas têm rota própria; as outras abrem o "Em breve". */
export function areaPath(area: PortalArea) {
  if (area.id === 'home') return '/banco'
  return area.ready ? `/banco/${area.id}` : `/banco/em-breve/${area.id}`
}

/** Área do endereço atual, para destacar no menu. */
export function areaFromPath(pathname: string) {
  const rest = pathname.replace(/^\/banco\/?/, '').replace(/^em-breve\//, '')
  const first = rest.split('/')[0] || 'home'
  // O comprovante é aberto a partir do Extrato.
  const id = first === 'comprovante' ? 'extrato' : first
  return findArea(id)?.id ?? ''
}
