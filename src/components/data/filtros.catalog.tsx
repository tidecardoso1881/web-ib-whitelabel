import { Demo } from '@/features/catalog/Showcase'
import type { CatalogEntry } from '@/features/catalog/types'
import { AccordionDemo, FilterSheetDemo } from './filtros.demos'

/**
 * A sanfona fica em Controles e o painel de filtros em Sobreposições, mas os dois nasceram
 * juntos (o painel usa a sanfona e o filtro de período), por isso moram aqui.
 */
const entries: CatalogEntry[] = [
  {
    id: 'sanfona',
    name: 'Sanfona (accordion)',
    group: 'controles',
    order: 6,
    description:
      'Títulos em linhas com a seta à direita; clicar abre o conteúdo logo abaixo. Pode deixar uma seção aberta por vez ou várias. É a base do painel de filtros.',
    figma: ['filtros-secoes'],
    render: () => (
      <Demo title="Perguntas frequentes (clique nos títulos)">
        <AccordionDemo />
      </Demo>
    ),
  },
  {
    id: 'painel-filtros',
    name: 'Painel de filtros',
    group: 'sobreposicoes',
    order: 7,
    description:
      'Painel lateral estreito (Figma "Filtros") com cada filtro numa seção da sanfona e os botões "Limpar" e "Filtrar" logo abaixo. Os filtros aplicados viram chips removíveis.',
    figma: ['filtros-secoes', 'filtro-periodo'],
    render: () => (
      <Demo title="Filtrar a lista (clique em Filtros)">
        <FilterSheetDemo />
      </Demo>
    ),
  },
]

export default entries
