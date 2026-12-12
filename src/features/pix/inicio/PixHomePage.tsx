import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CircleCheckBig,
  FileText,
  KeyRound,
  List,
  Plus,
  RefreshCw,
  SlidersVertical,
  UserCheck,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { ShortcutTile } from '@/components/actions/ShortcutTile'
import { EmptyState } from '@/components/feedback/EmptyState'
import { proximosAgendamentos, type PixDados } from '@/demo/pix'
import { OUTRAS_AREAS, PIX_EXTRAS, PIX_FEATURES } from '../routes'
import { PixPageHeader } from '../components/PixPageHeader'
import { usePixConta } from '../usePixConta'
import { AprovacoesCard, LimitesCard, ResumoCard } from './ResumoCards'
import { ContatosCard, EnviarCard, MinhasChavesCard } from './EnviarCards'
import { FluxoCard } from './FluxoCard'

/**
 * Atalhos na ordem do protótipo do Tide (12/12), com o Pix agendado como entrada própria.
 * `count` mostra a bolinha com o número; `countLabel` é [singular, plural] para o leitor de tela.
 */
const atalhos = (d: PixDados) => [
  { label: 'Receber Pix', icon: ArrowDownLeft, to: PIX_FEATURES.cobrar.path },
  { label: 'Enviar Pix', icon: ArrowUpRight, to: PIX_FEATURES.pagar.path },
  {
    label: 'Pix agendado',
    icon: CalendarClock,
    to: PIX_FEATURES.agendado.path,
    count: proximosAgendamentos(d).length,
    countLabel: ['agendamento ativo', 'agendamentos ativos'],
  },
  // Pix Automático (Bacen) é outro produto: fica "Em breve" nesta rodada (Tide, 12/12).
  { label: 'Pix automático', icon: RefreshCw, to: PIX_EXTRAS.automatico.path },
  { label: 'Enviar por planilha', icon: FileText, to: PIX_EXTRAS.planilha.path },
  { label: 'Minhas chaves', icon: KeyRound, to: PIX_FEATURES.chaves.path },
  { label: 'Favorecidos cadastrados', icon: UserCheck, to: PIX_EXTRAS.favorecidos.path },
  { label: 'Limites da conta', icon: SlidersVertical, to: OUTRAS_AREAS.limites },
  { label: 'Extrato Pix', icon: List, to: OUTRAS_AREAS.extratoPix },
  {
    label: 'Aprovações',
    icon: CircleCheckBig,
    to: OUTRAS_AREAS.aprovacoes,
    count: d.aprovacoesPendentes,
    countLabel: ['pendente', 'pendentes'],
  },
]

/**
 * Tela inicial do Pix (H6.1, Figma "PIX - Painel"): atalhos, enviar, minhas chaves e
 * contatos recorrentes à esquerda; fluxo de caixa, resumo, aprovações e limites à direita.
 */
export function PixHomePage() {
  const navigate = useNavigate()
  const { account, dados } = usePixConta()
  if (!account || !dados)
    return <EmptyState kind="erro" title="Não foi possível abrir o Pix desta conta." />

  return (
    <>
      <PixPageHeader title="Pix" />
      <nav aria-label="Atalhos do Pix">
        <ul className="flex flex-wrap gap-4">
          {atalhos(dados).map((a) => (
            <li key={a.label} className="relative">
              <ShortcutTile
                icon={a.icon}
                onClick={() => navigate(a.to)}
                aria-label={
                  a.count && a.countLabel
                    ? `${a.label}, ${a.count} ${a.countLabel[a.count === 1 ? 0 : 1]}`
                    : undefined
                }
              >
                {a.label}
              </ShortcutTile>
              {a.count ? (
                <span
                  aria-hidden
                  className="absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-light px-1.5 text-caption font-bold text-content-on-light"
                >
                  {a.count}
                </span>
              ) : null}
            </li>
          ))}
          <li>
            <ShortcutTile icon={Plus} disabled title="Em breve nesta demonstração">
              Organizar atalhos
            </ShortcutTile>
          </li>
        </ul>
      </nav>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <EnviarCard dados={dados} />
          <MinhasChavesCard dados={dados} />
          <ContatosCard dados={dados} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <FluxoCard accountId={account.id} />
          <ResumoCard dados={dados} />
          <AprovacoesCard dados={dados} />
          <LimitesCard dados={dados} />
        </div>
      </div>
    </>
  )
}
