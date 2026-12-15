import { Demo } from '@ib/ui/catalogo/Showcase'
import type { CatalogEntry } from '@ib/ui/catalogo/types'
import { Alert } from './Alert'
import { Badge } from './Badge'
import { ClosableAlertDemo, ToastDemo } from './feedback.demos'
import { HelpCard } from './HelpCard'
import { RecursoBloqueado } from './RecursoBloqueado'
import { Highlight } from './Highlight'

const entries: CatalogEntry[] = [
  {
    id: 'toast',
    name: 'Aviso rápido (toast)',
    group: 'feedback',
    order: 1,
    description:
      'Confirma o que acabou de acontecer, como "Cadastro enviado para análise". Cartão branco com texto escuro, como no Figma; some em 5 segundos ou pelo X.',
    usage: [
      'O tempo para enquanto o mouse está em cima, para dar tempo de ler.',
      'Erros são anunciados na hora pelo leitor de tela; os outros avisos, quando a pessoa para.',
    ],
    figma: ['toast', 'toast-texto'],
    render: () => (
      <Demo title="Mostre um aviso (clique)" wide>
        <ToastDemo />
      </Demo>
    ),
  },
  {
    id: 'selo',
    name: 'Selo de status',
    group: 'feedback',
    order: 2,
    description:
      'Etiqueta discreta com o status de algo, como "Solicitação em análise". A cor aparece só num ponto; o texto sempre diz o status.',
    figma: ['selos'],
    render: () => (
      <>
        <Demo title="Como no Figma">
          <Badge>Solicitação em análise</Badge>
          <Badge>Limite temporário ativo</Badge>
          <Badge>Ativo</Badge>
        </Demo>
        <Demo title="Com cor de status">
          <Badge tone="sucesso">Pago</Badge>
          <Badge tone="atencao">Vence hoje</Badge>
          <Badge tone="erro">Vencido</Badge>
          <Badge tone="info">Agendado</Badge>
        </Demo>
      </>
    ),
  },
  {
    id: 'aviso',
    name: 'Aviso na tela',
    group: 'feedback',
    order: 3,
    description:
      'Explica algo perto de onde importa e fica até a pessoa resolver ou fechar. Sempre diz o que fazer a seguir quando houver.',
    render: () => (
      <>
        <Demo title="Tipos" wide>
          <div className="flex w-full flex-col gap-3">
            <Alert tone="info" title="O PIX agendado sai às 8h do dia escolhido" />
            <Alert tone="sucesso" title="Remessa processada: 128 boletos registrados" />
            <Alert tone="atencao" title="Seu certificado digital vence em 5 dias" />
            <Alert tone="erro" title="3 boletos da remessa foram recusados">
              Confira o CPF dos pagadores e envie o arquivo de novo.
            </Alert>
          </div>
        </Demo>
        <Demo title="Com ação e fechar" wide>
          <ClosableAlertDemo />
        </Demo>
      </>
    ),
  },
  {
    id: 'dica-destaque',
    name: 'Dica de destaque',
    group: 'feedback',
    order: 4,
    description:
      'Faixa na cor da marca que chama para uma ação importante, como no Figma. A faixa inteira é clicável.',
    figma: ['dica-destaque'],
    render: () => (
      <Demo title="Chamado para ação">
        <Highlight action="Clique aqui para conferir" href="#dica-destaque">
          Você tem boletos a receber.
        </Highlight>
      </Demo>
    ),
  },
  {
    id: 'duvida',
    name: 'Ajuda da tela',
    group: 'feedback',
    order: 5,
    description:
      'Cartão "Ficou com alguma dúvida?" (Figma "Dúvida"): fechado ocupa pouco; aberto explica como a tela funciona.',
    render: () => (
      <Demo title="Abra a ajuda (clique)">
        <HelpCard>
          Passe o mouse sobre os pontos de interrogação para ver como funciona cada parte. Você
          também pode reorganizar os blocos pelo botão de organizar, no topo da tela.
        </HelpCard>
      </Demo>
    ),
  },
  {
    id: 'recurso-bloqueado',
    name: 'Recurso bloqueado',
    group: 'feedback',
    order: 6,
    description:
      'Tela de um recurso fora da demonstração comercial: a trilha e o título ficam nítidos, a página de verdade aparece desfocada e sem clique, e um cartão convida a falar com a gente. Quem controla é o registro src/config/recursos.ts.',
    usage: [
      'Nunca esconda o recurso: ele continua no menu, com cadeado, para mostrar a amplitude do banco.',
      'Use useRecurso(id) para saber se algo está liberado; não crie listas de bloqueados fora do registro.',
    ],
    render: () => (
      <Demo title="Aprovações bloqueada" wide>
        <div className="w-full">
          <RecursoBloqueado id="aprovacoes" tituloRecurso="Aprovações" modoCatalogo>
            <section className="flex flex-1 flex-col gap-4">
              <header>Cabeçalho da página</header>
              <div className="h-40 rounded-lg bg-surface" />
              <div className="h-40 rounded-lg bg-surface" />
            </section>
          </RecursoBloqueado>
        </div>
      </Demo>
    ),
  },
]

export default entries
