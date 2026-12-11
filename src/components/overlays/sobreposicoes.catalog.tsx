import { Demo } from '@/features/catalog/Showcase'
import type { CatalogEntry } from '@/features/catalog/types'
import {
  ActionsMenuDemo,
  ChoicePopoverDemo,
  ConfirmDemo,
  ModalDemo,
  SheetDemo,
  TooltipDemo,
} from './sobreposicoes.demos'

const entries: CatalogEntry[] = [
  {
    id: 'confirmacao',
    name: 'Confirmação',
    group: 'sobreposicoes',
    order: 1,
    description:
      'Pergunta antes de uma ação que não se desfaz (Figma "Confirmação"). Não fecha clicando fora e o foco começa em "Não, voltar", a escolha segura.',
    figma: ['modal-confirmacao'],
    render: () => (
      <Demo title="Excluir com confirmação (clique)">
        <ConfirmDemo />
      </Demo>
    ),
  },
  {
    id: 'modal',
    name: 'Janela (modal)',
    group: 'sobreposicoes',
    order: 2,
    description:
      'Janela sobre a tela para uma tarefa curta, como exportar um relatório. Prende o foco dentro, fecha com Esc, pelo X ou clicando fora, e devolve o foco a quem abriu.',
    figma: ['modal-exportar', 'modal-token'],
    render: () => (
      <Demo title="Exportar relatório (clique)">
        <ModalDemo />
      </Demo>
    ),
  },
  {
    id: 'painel-lateral',
    name: 'Painel lateral (shelf)',
    group: 'sobreposicoes',
    order: 3,
    description:
      'Detalhes de um item sem sair da lista (Figma "Pagador"): entra pela direita, rola por dentro e mantém os botões fixos embaixo.',
    figma: ['painel-lateral', 'detalhes-modal'],
    render: () => (
      <Demo title="Ver detalhes do pagador (clique)">
        <SheetDemo />
      </Demo>
    ),
  },
  {
    id: 'menu-acoes',
    name: 'Menu de ações',
    group: 'sobreposicoes',
    order: 4,
    description:
      'Os três pontos no fim da linha abrem as ações do item numa lista branca. Setas andam, Enter escolhe, Esc fecha.',
    figma: ['tabela-acoes-lote'],
    render: () => (
      <Demo title="Ações do boleto (clique nos três pontos)" wide>
        <ActionsMenuDemo />
      </Demo>
    ),
  },
  {
    id: 'popup-escolha',
    name: 'Popup de escolha',
    group: 'sobreposicoes',
    order: 5,
    description:
      'Escolha rápida junto ao botão que abriu (Figma "Popup - Baixar ou Enviar"): título na cor da marca, opções e um botão para seguir.',
    render: () => (
      <Demo title="Baixar ou enviar (clique)">
        <ChoicePopoverDemo />
      </Demo>
    ),
  },
  {
    id: 'tooltip',
    name: 'Dica (tooltip)',
    group: 'sobreposicoes',
    order: 6,
    description:
      'Informação extra ao passar o mouse ou focar pelo teclado (Figma "Tooltip escuro"). Só complementa: o essencial fica sempre visível.',
    figma: ['tooltip'],
    render: () => (
      <Demo title="Passe o mouse ou use Tab">
        <TooltipDemo />
      </Demo>
    ),
  },
]

export default entries
