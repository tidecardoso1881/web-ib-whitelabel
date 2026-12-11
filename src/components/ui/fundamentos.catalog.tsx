import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Copy,
  Download,
  EllipsisVertical,
  Eye,
  Filter,
  Info,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react'
import { useState, type ComponentType, type SVGProps } from 'react'
import { Demo } from '@/features/catalog/Showcase'
import type { CatalogEntry } from '@/features/catalog/types'
import { cn } from '@/lib/cn'
import { menuIcons } from './icons/menuIcons'
import { Spinner } from './Spinner'

const actionIcons = {
  Eye,
  Download,
  Upload,
  Filter,
  Search,
  Trash2,
  Copy,
  Calendar,
  Bell,
  ChevronRight,
  ArrowRight,
  EllipsisVertical,
  Plus,
  Check,
  X,
  RefreshCw,
  Info,
  CircleCheck,
  CircleAlert,
  TriangleAlert,
}

function IconTile({
  Icon,
  label,
  note,
}: {
  Icon: ComponentType<SVGProps<SVGSVGElement>>
  label: string
  note?: string
}) {
  return (
    <li className="flex flex-col items-center gap-2 rounded-md px-2 py-3 text-center">
      <Icon aria-hidden className="size-6 text-content" />
      <span className="text-caption text-content-secondary">{label}</span>
      {note && <span className="text-caption text-brand-primary">{note}</span>}
    </li>
  )
}

/** Simula um envio: o botão mostra "Salvando" com o indicador por alguns segundos. */
function SavingDemo() {
  const [saving, setSaving] = useState(false)
  return (
    <button
      type="button"
      disabled={saving}
      aria-busy={saving}
      onClick={() => {
        setSaving(true)
        setTimeout(() => setSaving(false), 2500)
      }}
      className="flex h-control-md min-w-36 items-center justify-center gap-2 rounded-md bg-brand-fill px-5 text-button text-on-brand disabled:cursor-progress"
    >
      {saving ? (
        <>
          <Spinner size="sm" label={null} /> Salvando…
        </>
      ) : (
        'Salvar'
      )}
    </button>
  )
}

/** Simula um cartão buscando dados: o conteúdo esmaece e o indicador aparece no meio. */
function RefreshDemo() {
  const [loading, setLoading] = useState(false)
  return (
    <div className="flex w-full flex-wrap items-center gap-4">
      <div aria-busy={loading} className="relative w-60 rounded-lg bg-surface p-4 shadow-card">
        <div className={cn('flex flex-col gap-1', loading && 'opacity-30')}>
          <span className="text-caption text-content-muted">Saldo disponível</span>
          <span className="text-title text-content">R$ 193.458,92</span>
        </div>
        {loading && (
          <div className="absolute inset-0 grid place-items-center">
            <Spinner size="lg" label="Atualizando saldo" className="text-brand-primary" />
          </div>
        )}
      </div>
      <button
        type="button"
        disabled={loading}
        onClick={() => {
          setLoading(true)
          setTimeout(() => setLoading(false), 2500)
        }}
        className="flex h-control-sm items-center gap-2 rounded-md border border-brand-primary px-4 text-button text-brand-primary disabled:opacity-50"
      >
        <RefreshCw aria-hidden className="size-4" /> Atualizar
      </button>
    </div>
  )
}

const entries: CatalogEntry[] = [
  {
    id: 'icones',
    name: 'Ícones',
    group: 'fundamentos',
    order: 1,
    description:
      'Ícones lucide-react, continuação do Feather usado no Figma. Pix, Multicontas e Crédito não existem na biblioteca e têm desenho próprio no mesmo traço. Todos herdam a cor do texto, então acompanham a marca e o tema.',
    usage: [
      '16 px em textos pequenos, 20 px em botões, campos e menu, 24 px em atalhos.',
      'Ícone sozinho sempre tem nome para leitor de tela.',
    ],
    figma: ['menu-icones'],
    render: () => (
      <>
        <Demo title="Menu: um ícone por épico, na ordem do Figma" wide>
          <ul className="grid w-full grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-1">
            {menuIcons.map(({ id, label, Icon, custom }) => (
              <IconTile key={id} Icon={Icon} label={label} note={custom ? 'próprio' : undefined} />
            ))}
          </ul>
        </Demo>
        <Demo title="Ações mais usadas" wide>
          <ul className="grid w-full grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-1">
            {Object.entries(actionIcons).map(([name, Icon]) => (
              <IconTile key={name} Icon={Icon} label={name} />
            ))}
          </ul>
        </Demo>
        <Demo title="Cor vem dos tokens">
          <Download aria-hidden className="size-6 text-content" />
          <Download aria-hidden className="size-6 text-brand-primary" />
          <CircleCheck aria-hidden className="size-6 text-success" />
          <TriangleAlert aria-hidden className="size-6 text-warning" />
          <CircleAlert aria-hidden className="size-6 text-danger" />
          <Info aria-hidden className="size-6 text-info" />
        </Demo>
        <Demo title="Tamanhos: 16, 20 e 24 px">
          <Download aria-hidden className="size-4 text-content" />
          <Download aria-hidden className="size-5 text-content" />
          <Download aria-hidden className="size-6 text-content" />
        </Demo>
      </>
    ),
  },
  {
    id: 'carregando',
    name: 'Carregando',
    group: 'fundamentos',
    order: 2,
    description:
      'Indicador de espera, usado dentro de botões e em áreas que estão buscando dados. Clique nos exemplos para ver funcionando.',
    usage: [
      'No botão: troca o texto por "Salvando…" e bloqueia novos cliques.',
      'Em áreas: o conteúdo esmaece e o indicador aparece por cima.',
      'Se o sistema pede menos movimento (ex.: Windows com animações desligadas), gira mais devagar, mas não para.',
    ],
    render: () => (
      <>
        <Demo title="Num botão (clique)">
          <SavingDemo />
        </Demo>
        <Demo title="Numa área (clique em Atualizar)">
          <RefreshDemo />
        </Demo>
        <Demo title="Tamanhos: 16, 20 e 32 px">
          <Spinner size="sm" />
          <Spinner />
          <Spinner size="lg" />
        </Demo>
        <Demo title="Sobre fundo claro" surface="light">
          <Spinner className="text-content-on-light" />
          <Spinner size="lg" className="text-content-on-light" />
        </Demo>
      </>
    ),
  },
]

export default entries
