import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  KeyRound,
  List,
  ScanLine,
  SlidersVertical,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { ShortcutTile } from '@/components/actions/ShortcutTile'
import { EmptyState } from '@/components/feedback/EmptyState'
import { OUTRAS_AREAS, PIX_FEATURES } from '../routes'
import { PixPageHeader } from '../components/PixPageHeader'
import { usePixConta } from '../usePixConta'
import { AprovacoesCard, LimitesCard, ResumoCard } from './ResumoCards'
import { ContatosCard, EnviarCard, MinhasChavesCard } from './EnviarCards'
import { FluxoCard } from './FluxoCard'

const ATALHOS = [
  { label: 'Receber Pix', icon: ArrowDownLeft, to: PIX_FEATURES.cobrar.path },
  { label: 'Enviar Pix', icon: ArrowUpRight, to: PIX_FEATURES.pagar.path },
  { label: 'Ler QR Code', icon: ScanLine, to: PIX_FEATURES['ler-qr'].path },
  { label: 'Minhas chaves', icon: KeyRound, to: PIX_FEATURES.chaves.path },
  { label: 'Pix agendado', icon: CalendarClock, to: PIX_FEATURES.agendado.path },
  { label: 'Extrato Pix', icon: List, to: OUTRAS_AREAS.extratoPix },
  { label: 'Limites da conta', icon: SlidersVertical, to: OUTRAS_AREAS.limites },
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
          {ATALHOS.map((a) => (
            <li key={a.label}>
              <ShortcutTile icon={a.icon} onClick={() => navigate(a.to)}>
                {a.label}
              </ShortcutTile>
            </li>
          ))}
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
