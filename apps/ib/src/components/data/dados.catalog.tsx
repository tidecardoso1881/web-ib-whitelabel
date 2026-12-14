import { Demo } from '@/features/catalog/Showcase'
import type { CatalogEntry } from '@/features/catalog/types'
import {
  CalendarDemo,
  CopyTableDemo,
  MoneyDemo,
  ExpandableTableDemo,
  PaginationDemo,
  PeriodFilterDemo,
  SelectableTableDemo,
} from './dados.demos'
import { PjListDemo } from './lista.demos'

const entries: CatalogEntry[] = [
  {
    id: 'molde-lista-pj',
    name: 'Molde de lista PJ',
    group: 'dados',
    order: 0,
    description:
      'O jeito padrão de toda lista do banco: abas por situação com o total, barra à direita sempre no mesmo lugar (Configurações para baixar a tabela, Recarregar e Filtrar), status com ícone e texto, segunda linha cinza com o complemento, três pontos por linha com Detalhes e Baixar comprovante, ações fixas ao rolar de lado e uma só paginação.',
    render: () => (
      <Demo title="Transações (troque a aba, filtre por tipo, abra os três pontos)" wide>
        <PjListDemo />
      </Demo>
    ),
  },
  {
    id: 'tabela',
    name: 'Tabela',
    group: 'dados',
    order: 1,
    description:
      'Lista de itens com cabeçalho na cor da marca, ordenação ao clicar no título da coluna, "Selecionar tudo", três pontos por linha e, ao marcar linhas, os botões de ação em lote embaixo.',
    figma: ['tabela-lista', 'tabela-acoes-lote'],
    render: () => (
      <Demo title="Boletos pendentes (marque linhas, ordene pelas colunas)" wide>
        <SelectableTableDemo />
      </Demo>
    ),
  },
  {
    id: 'copiar-na-celula',
    name: 'Copiar na célula',
    group: 'dados',
    order: 2,
    description:
      'Botão ao lado de um código para copiar com um clique. O ícone vira um visto por dois segundos e o leitor de tela ouve "Copiado".',
    figma: ['tabela-copiar'],
    render: () => (
      <Demo title="Copie o nosso número" wide>
        <CopyTableDemo />
      </Demo>
    ),
  },
  {
    id: 'linhas-expansiveis',
    name: 'Linhas que abrem',
    group: 'dados',
    order: 3,
    description:
      'Resumo em que cada linha abre os detalhes logo abaixo, pela seta no fim da linha. Mais de uma linha pode ficar aberta.',
    figma: ['tabela-expansivel'],
    render: () => (
      <Demo title="Resumo por situação (clique nas setas)" wide>
        <ExpandableTableDemo />
      </Demo>
    ),
  },
  {
    id: 'paginacao',
    name: 'Paginação',
    group: 'dados',
    order: 4,
    description:
      'Linhas por página à esquerda, setas com a faixa "1 - 25 de 240" no meio e as páginas à direita, com a atual na cor da marca. Muitas páginas viram "…".',
    figma: ['paginacao'],
    render: () => (
      <Demo title="240 linhas" wide>
        <PaginationDemo />
      </Demo>
    ),
  },
  {
    id: 'calendario',
    name: 'Calendário',
    group: 'dados',
    order: 5,
    description:
      'Calendário branco com o mês no topo e setas redondas; a semana começa na segunda. Hoje fica em destaque e o dia escolhido num círculo escuro. As setas do teclado andam entre os dias.',
    figma: ['calendario'],
    render: () => (
      <Demo title="Escolha um dia">
        <CalendarDemo />
      </Demo>
    ),
  },
  {
    id: 'filtro-periodo',
    name: 'Filtro de período',
    group: 'dados',
    order: 6,
    description:
      'Períodos prontos ou "Personalizado", que abre Início e Fim. As datas podem ser digitadas (as barras entram sozinhas) ou escolhidas no calendário; o fim não pode vir antes do início. Ao filtrar, o período vira um chip removível.',
    figma: ['filtro-periodo', 'filtros-secoes'],
    render: () => (
      <Demo title="Filtrar por período">
        <PeriodFilterDemo />
      </Demo>
    ),
  },
  {
    id: 'valor-em-dinheiro',
    name: 'Valor em dinheiro',
    group: 'dados',
    order: 7,
    description:
      'Todo valor em reais do banco usa este componente. "Ocultar valores" (o olho do topo) troca todos por "R$ •••" de uma vez e fica guardado no navegador.',
    render: () => (
      <Demo title="Clique em Ocultar valores">
        <MoneyDemo />
      </Demo>
    ),
  },
]

export default entries
