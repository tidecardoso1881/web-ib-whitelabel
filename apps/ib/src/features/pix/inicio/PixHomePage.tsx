import { ConsultaEstado } from '@ib/ui/feedback/ConsultaEstado'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleCheckBig,
  FileText,
  KeyRound,
  List,
  RefreshCw,
  SlidersVertical,
  UserCheck,
} from 'lucide-react'
import { ShortcutStrip, type Shortcut } from '@ib/ui/actions/ShortcutStrip'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import type { PixDados } from '@ib/contratos/pix'
import { OUTRAS_AREAS, PIX_EXTRAS, PIX_FEATURES } from '../routes'
import { PixPageHeader } from '../components/PixPageHeader'
import { usePixConta } from '../usePixConta'
import { AprovacoesCard, LimitesCard, ResumoCard } from './ResumoCards'
import { ContatosCard, EnviarCard, MinhasChavesCard } from './EnviarCards'
import { FluxoCard } from './FluxoCard'

/**
 * Atalhos na ordem do protótipo do Tide (12/12). O Pix agendado entra pelo link do Resumo.
 * Faixa padrão de atalhos (ShortcutStrip): "Organizar atalhos" deixa escolher quais aparecem.
 */
const atalhos = (d: PixDados): Shortcut[] => [
  { id: 'receber', label: 'Receber Pix', icon: ArrowDownLeft, to: PIX_FEATURES.cobrar.path },
  { id: 'enviar', label: 'Enviar Pix', icon: ArrowUpRight, to: PIX_FEATURES.pagar.path },
  // Pix Automático (Bacen) é outro produto: fica "Em breve" nesta rodada (Tide, 12/12).
  { id: 'automatico', label: 'Pix automático', icon: RefreshCw, to: PIX_EXTRAS.automatico.path },
  { id: 'planilha', label: 'Enviar por planilha', icon: FileText, to: PIX_EXTRAS.planilha.path },
  { id: 'chaves', label: 'Minhas chaves', icon: KeyRound, to: PIX_FEATURES.chaves.path },
  {
    id: 'favorecidos',
    label: 'Favorecidos cadastrados',
    icon: UserCheck,
    to: PIX_EXTRAS.favorecidos.path,
  },
  { id: 'limites', label: 'Limites da conta', icon: SlidersVertical, to: OUTRAS_AREAS.limites },
  { id: 'extrato', label: 'Extrato Pix', icon: List, to: OUTRAS_AREAS.extratoPix },
  {
    id: 'aprovacoes',
    label: 'Aprovações',
    icon: CircleCheckBig,
    to: OUTRAS_AREAS.aprovacoes,
    count: d.aprovacoesPendentes,
    countLabel: `${d.aprovacoesPendentes} ${d.aprovacoesPendentes === 1 ? 'pendente' : 'pendentes'}`,
  },
]

/**
 * Tela inicial do Pix (H6.1, Figma "PIX - Painel"): atalhos, enviar, minhas chaves e
 * contatos recorrentes à esquerda; fluxo de caixa, resumo, aprovações e limites à direita.
 */
export function PixHomePage() {
  const { account, dados, consulta } = usePixConta()
  if (!dados && (consulta.carregando || consulta.erro)) return <ConsultaEstado {...consulta} />
  if (!account || !dados)
    return <EmptyState kind="erro" title="Não foi possível abrir o Pix desta conta." />

  return (
    <>
      <PixPageHeader title="Pix" />
      <nav aria-label="Atalhos do Pix" data-tour="pix-atalhos">
        <ShortcutStrip
          label="Atalhos"
          items={atalhos(dados)}
          storageKey={`ib:pix:atalhos:${account.id}`}
        />
      </nav>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <div data-tour="pix-enviar">
            <EnviarCard dados={dados} />
          </div>
          <MinhasChavesCard dados={dados} />
          <ContatosCard dados={dados} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <FluxoCard fluxos={dados.fluxos} />
          <div data-tour="pix-resumo">
            <ResumoCard dados={dados} />
          </div>
          <AprovacoesCard dados={dados} />
          <LimitesCard dados={dados} />
        </div>
      </div>
    </>
  )
}
