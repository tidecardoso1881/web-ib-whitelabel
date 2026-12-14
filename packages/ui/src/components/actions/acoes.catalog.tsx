import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  CircleDollarSign,
  Download,
  KeyRound,
  Pencil,
  QrCode,
  Send,
  Trash2,
} from 'lucide-react'
import { PixIcon } from '@ib/ui/ui/icons/customIcons'
import { Demo, StateGrid } from '@ib/ui/catalogo/Showcase'
import type { CatalogEntry } from '@ib/ui/catalogo/types'
import { Button, type ButtonVariant } from './Button'
import { IconButton } from './IconButton'
import { ShortcutTile } from './ShortcutTile'
import { ShortcutStrip, type Shortcut } from './ShortcutStrip'
import { FilterDemo, PeriodDemo, SendDemo, ShortcutTabsDemo } from './acoes.demos'

const variantLabels: Record<ButtonVariant, string> = {
  primary: 'Principal',
  secondary: 'Secundário',
  ghost: 'Texto',
}

const atalhosPix: Shortcut[] = [
  { id: 'pagar', label: 'Pagar com Pix', icon: Send, to: '/banco/em-breve/pix' },
  { id: 'qr', label: 'Ler QR code', icon: QrCode, to: '/banco/em-breve/pix' },
  { id: 'cobrar', label: 'Cobrar com QR code', icon: CircleDollarSign, to: '/banco/em-breve/pix' },
  { id: 'chaves', label: 'Minhas chaves', icon: KeyRound, to: '/banco/em-breve/pix' },
  {
    id: 'agendar',
    label: 'Pix agendado',
    icon: CalendarClock,
    to: '/banco/em-breve/pix',
    isNew: true,
  },
]

const entries: CatalogEntry[] = [
  {
    id: 'botao',
    name: 'Botão',
    group: 'acoes',
    order: 1,
    description:
      'Ação com texto. No Figma, o botão tem contorno da marca e, ao passar o mouse, vira um degradê com brilho. Ligado ou pressionado, fica preenchido.',
    usage: [
      'Um único botão Principal por tela ou etapa; o resto é Secundário ou Texto.',
      'Tamanho padrão de 40 px; o de 32 px é para tabelas, filtros e cartões.',
      'Carregando: o texto muda (ex.: "Enviando…") e novos cliques ficam bloqueados.',
    ],
    figma: ['botoes'],
    render: () => (
      <>
        <StateGrid
          title="Variações e estados"
          states={['Normal', 'Passar o mouse', 'Com ícone', 'Desabilitado']}
          rows={(['primary', 'secondary', 'ghost'] as const).map((variant) => ({
            label: variantLabels[variant],
            cells: [
              <Button key="n" variant={variant}>
                Continuar
              </Button>,
              <Button key="h" variant={variant} preview="hover">
                Continuar
              </Button>,
              <Button key="i" variant={variant} icon={Download}>
                Baixar
              </Button>,
              <Button key="d" variant={variant} disabled>
                Continuar
              </Button>,
            ],
          }))}
        />
        <Demo title="Carregando (clique)">
          <SendDemo />
          <Button variant="secondary" loading loadingText="Gerando…" size="sm">
            Gerar PDF
          </Button>
        </Demo>
        <Demo title="Tamanhos: 40 e 32 px">
          <Button iconEnd={ArrowRight}>Avançar</Button>
          <Button size="sm" iconEnd={ArrowRight}>
            Avançar
          </Button>
          <Button variant="secondary" size="sm">
            Cancelar
          </Button>
        </Demo>
        <Demo title="Ação principal e secundária juntas" wide>
          <Button variant="ghost">Cancelar</Button>
          <Button variant="secondary">Salvar rascunho</Button>
          <Button iconEnd={ArrowRight}>Confirmar</Button>
        </Demo>
      </>
    ),
  },
  {
    id: 'botao-icone',
    name: 'Botão de ícone',
    group: 'acoes',
    order: 2,
    description:
      'Ação só com ícone. O nome da ação aparece num balão ao passar o mouse ou chegar pelo teclado, e sempre vai para o leitor de tela.',
    usage: [
      'Contorno: ações ao lado de botões com texto.',
      'Redondo: "ver detalhes" no fim de linhas e cartões.',
      'Só ícone: ações dentro de tabelas (editar, excluir).',
    ],
    figma: ['botao-detalhes'],
    render: () => (
      <>
        <StateGrid
          title="Variações e estados"
          states={['Normal', 'Passar o mouse', 'Desabilitado']}
          rows={[
            {
              label: 'Contorno',
              cells: [
                <IconButton key="n" icon={Download} label="Baixar" />,
                <div key="h" className="pt-8">
                  <IconButton icon={Download} label="Baixar" preview="hover" />
                </div>,
                <IconButton key="d" icon={Download} label="Baixar" disabled />,
              ],
            },
            {
              label: 'Redondo',
              cells: [
                <IconButton key="n" icon={ChevronRight} label="Ver detalhes" variant="round" />,
                <div key="h" className="pl-28">
                  <IconButton
                    icon={ChevronRight}
                    label="Ver detalhes"
                    variant="round"
                    labelSide="left"
                    preview="hover"
                  />
                </div>,
                <IconButton
                  key="d"
                  icon={ChevronRight}
                  label="Ver detalhes"
                  variant="round"
                  disabled
                />,
              ],
            },
            {
              label: 'Só ícone',
              cells: [
                <IconButton key="n" icon={Trash2} label="Excluir" variant="plain" />,
                <div key="h" className="pt-8">
                  <IconButton icon={Trash2} label="Excluir" variant="plain" preview="hover" />
                </div>,
                <IconButton key="d" icon={Trash2} label="Excluir" variant="plain" disabled />,
              ],
            },
          ]}
        />
        <Demo title="Numa linha de lista" wide>
          <div className="flex w-full items-center gap-4 rounded-md bg-surface px-4 py-3">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-detail text-content">Pix enviado para Maria Souza</span>
              <span className="text-caption text-content-muted">Hoje, 14:32 · R$ 250,00</span>
            </div>
            <IconButton icon={Pencil} label="Editar" variant="plain" />
            <IconButton icon={Trash2} label="Excluir" variant="plain" />
            <IconButton icon={ChevronRight} label="Ver detalhes" variant="round" labelSide="left" />
          </div>
        </Demo>
      </>
    ),
  },
  {
    id: 'botao-liga-desliga',
    name: 'Botão liga e desliga',
    group: 'acoes',
    order: 3,
    description:
      'Botão que fica ligado ou desligado, no estado "Ativado" do Figma. Serve para filtros rápidos e escolhas entre poucas opções.',
    usage: [
      'Ligado: preenchido na cor da marca. Desligado: só o contorno.',
      'O leitor de tela informa se está ligado ou não.',
    ],
    figma: ['botoes'],
    render: () => (
      <>
        <Demo title="Período do extrato (clique)">
          <PeriodDemo />
        </Demo>
        <Demo title="Filtro que liga e desliga (clique)">
          <FilterDemo />
        </Demo>
      </>
    ),
  },
  {
    id: 'atalho',
    name: 'Atalho em bloco',
    group: 'acoes',
    order: 4,
    description:
      'Bloco com ícone e nome, usado nos atalhos da Home e do Pix. Quando os atalhos funcionam como abas, o escolhido ganha contorno e cor da marca.',
    figma: ['atalho-bloco'],
    render: () => (
      <>
        <StateGrid
          title="Estados"
          states={['Normal', 'Passar o mouse', 'Escolhido', 'Desabilitado']}
          rows={[
            {
              label: 'Atalho',
              cells: [
                <ShortcutTile key="n" icon={PixIcon}>
                  Pix
                </ShortcutTile>,
                <ShortcutTile key="h" icon={PixIcon} preview="hover">
                  Pix
                </ShortcutTile>,
                <ShortcutTile key="s" icon={PixIcon} selected>
                  Pix
                </ShortcutTile>,
                <ShortcutTile key="d" icon={PixIcon} disabled>
                  Pix
                </ShortcutTile>,
              ],
            },
          ]}
        />
        <Demo title="Atalhos do Pix como abas (clique)" wide>
          <ShortcutTabsDemo />
        </Demo>
      </>
    ),
  },
  {
    id: 'faixa-de-atalhos',
    name: 'Faixa de atalhos da área',
    group: 'acoes',
    order: 5,
    description:
      'Toda área começa com uma faixa de atalhos para as tarefas mais usadas. O selo "Novidade" marca o que é novo e o último bloco, "Organizar atalhos", deixa cada pessoa escolher quais aparecem e em que ordem (arrastando ou pelos botões de subir e descer; fica guardado no navegador). Sem escolha salva, todos aparecem na ordem predefinida.',
    render: () => (
      <Demo title="Atalhos de Pix (abra Organizar atalhos)" wide>
        <ShortcutStrip label="Atalhos de Pix" items={atalhosPix} storageKey="ib:atalhos:catalogo" />
      </Demo>
    ),
  },
]

export default entries
