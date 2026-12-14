import type { ReactNode } from 'react'
import type { FigmaRefId } from './figmaRefs'

/** Grupos do catálogo, na ordem do menu. */
export const catalogGroups = [
  { id: 'fundamentos', label: 'Fundamentos', step: 0 },
  { id: 'navegacao', label: 'Navegação', step: 0 },
  { id: 'acoes', label: 'Ações', step: 1 },
  { id: 'campos', label: 'Campos', step: 2 },
  { id: 'controles', label: 'Controles', step: 3 },
  { id: 'feedback', label: 'Feedback', step: 4 },
  { id: 'sobreposicoes', label: 'Sobreposições', step: 5 },
  { id: 'dados', label: 'Dados', step: 6 },
  { id: 'estados', label: 'Estados e segurança', step: 7 },
] as const

export type CatalogGroupId = (typeof catalogGroups)[number]['id']

/**
 * Um componente no catálogo. Cada componente declara a sua entrada num arquivo
 * `*.catalog.tsx` ao lado dele; o catálogo encontra sozinho (sem lista central).
 */
export interface CatalogEntry {
  /** Âncora na página, ex.: "button" → /componentes#button. */
  id: string
  name: string
  group: CatalogGroupId
  /** Ordem dentro do grupo (menor primeiro). */
  order?: number
  /** Para que serve, em uma frase. */
  description: string
  /** Quando usar e quando não usar. */
  usage?: string[]
  /** Recortes do Figma que servem de referência (só aparecem no computador com o cache). */
  figma?: FigmaRefId[]
  /** As demonstrações: variantes, tamanhos e estados. */
  render: () => ReactNode
}
