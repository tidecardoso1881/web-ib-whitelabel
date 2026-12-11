import { Demo } from '@/features/catalog/Showcase'
import type { CatalogEntry } from '@/features/catalog/types'
import {
  EmptyStatesDemo,
  NotificationBellDemo,
  PasswordDemo,
  SkeletonDemo,
  TokenDemo,
} from './estados.demos'

const entries: CatalogEntry[] = [
  {
    id: 'sino-notificacoes',
    name: 'Sino de notificações',
    group: 'estados',
    order: 1,
    description:
      'Fica no topo e mostra quantas notificações novas existem. Ao clicar, abre as 3 mais recentes, com marcar como lida, abrir e "Ver todas as notificações".',
    usage: [
      'O número some quando não há nada novo; o leitor de tela ouve "Notificações, 3 novas".',
      'Marcar como lida tira a notificação da lista na hora.',
    ],
    figma: ['sino-alerta', 'notificacoes'],
    render: () => (
      <Demo title="Clique no sino" wide>
        <NotificationBellDemo />
      </Demo>
    ),
  },
  {
    id: 'estado-vazio',
    name: 'Estado vazio e de erro',
    group: 'estados',
    order: 2,
    description:
      'Ocupa o lugar de uma lista ou de um card quando não há nada para mostrar, quando o filtro não achou nada ou quando algo falhou. Sempre diz o que fazer a seguir.',
    usage: [
      'Vazio: a pessoa ainda não tem nada ali. Sem resultado: o filtro não achou. Erro: algo falhou.',
      'O erro é anunciado na hora pelo leitor de tela e vem com "Tentar de novo".',
    ],
    figma: ['widget-vazio'],
    render: () => (
      <Demo title="Vazio, sem resultado e erro" wide>
        <EmptyStatesDemo />
      </Demo>
    ),
  },
  {
    id: 'esqueleto',
    name: 'Carregando (esqueleto)',
    group: 'estados',
    order: 3,
    description:
      'Desenha a forma do conteúdo enquanto ele chega, em translúcido, como na Home do Figma. Pulsa devagar; com "reduzir movimento" fica parado.',
    usage: [
      'Use no lugar de cards e listas que demoram. Para um botão, use o carregando do botão.',
    ],
    figma: ['carregando'],
    render: () => (
      <Demo title="Três cards da Home carregando" wide>
        <SkeletonDemo />
      </Demo>
    ),
  },
  {
    id: 'senha-teclado',
    name: 'Senha com teclado virtual',
    group: 'estados',
    order: 4,
    description:
      'Pede a senha eletrônica antes de aprovar algo. Cada tecla vale por dois números e a ordem muda a cada abertura, para proteger de quem espia a tela.',
    usage: [
      'O que foi digitado aparece só como pontos. Apagar tira o último dígito (também pela tecla Backspace).',
      'Quem confere a senha é o servidor: a tela só envia as teclas tocadas.',
    ],
    figma: ['modal-senha'],
    render: () => (
      <Demo title="Abra e toque 6 teclas" wide>
        <PasswordDemo />
      </Demo>
    ),
  },
  {
    id: 'token',
    name: 'Token',
    group: 'estados',
    order: 5,
    description:
      'Pede o código do aplicativo antes de aprovar algo. Uma caixa por número: o foco anda sozinho e colar o código inteiro preenche todas. O nome do aplicativo vem da marca.',
    usage: ['Na demonstração, o código 000000 mostra a mensagem de erro; qualquer outro passa.'],
    figma: ['modal-token'],
    render: () => (
      <Demo title="Abra e digite 6 números" wide>
        <TokenDemo />
      </Demo>
    ),
  },
]

export default entries
