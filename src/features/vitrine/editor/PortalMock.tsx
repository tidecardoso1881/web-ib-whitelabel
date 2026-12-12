import { ArrowDownLeft, ArrowUpRight, Bell, Copy, Eye, KeyRound, QrCode, Send } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { ShortcutTile } from '@/components/actions/ShortcutTile'
import { BrandCard } from '@/components/brand/BrandCard'
import { BrandBackdrop } from '@/components/brand/BrandBackdrop'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { Accordion } from '@/components/controls/Accordion'
import { Badge, type BadgeTone } from '@/components/feedback/Badge'
import { SideNavItem } from '@/components/navigation/SideNavItem'
import { menuIcons } from '@/components/ui/icons/menuIcons'
import { useBrand } from '@/theme/BrandContext'

/** Seções da prévia, na ordem do menu. FAQ usa o ícone de Ajuda. */
const SECTIONS = [
  { id: 'home', label: 'Início' },
  { id: 'pix', label: 'Pix' },
  { id: 'cobranca', label: 'Cobrança' },
  { id: 'extrato', label: 'Extrato' },
  { id: 'limites', label: 'Limites' },
  { id: 'ajuda', label: 'FAQ' },
] as const

type SectionId = (typeof SECTIONS)[number]['id']

const iconOf = (id: string) => menuIcons.find((m) => m.id === id)!.Icon

function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-surface p-4">
      {title && <span className="text-label text-content">{title}</span>}
      {children}
    </div>
  )
}

function Home() {
  const { brand } = useBrand()
  return (
    <>
      <p className="text-subtitle text-content">
        Olá! Bem-vindo ao{' '}
        <span className="font-brand text-brand-primary">{brand.name || 'seu banco'}</span>
      </p>
      <div className="grid gap-3 md:grid-cols-[1fr_1.2fr]">
        <Panel title="Entradas e saídas">
          <div className="flex h-20 items-end gap-1.5">
            {[40, 70, 55, 90, 35, 75, 60].map((h, i) => (
              <span
                key={i}
                className={`flex-1 rounded-t-xs ${i % 2 ? 'bg-brand-secondary' : 'bg-brand-fill'}`}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </Panel>
        <BrandCard className="w-full" />
      </div>
    </>
  )
}

function Pix() {
  const tiles = [
    { Icon: Send, label: 'Transferir' },
    { Icon: QrCode, label: 'Pagar com QR Code' },
    { Icon: Copy, label: 'Pix Copia e Cola' },
    { Icon: KeyRound, label: 'Minhas chaves' },
  ]
  return (
    <div className="flex flex-wrap gap-3">
      {tiles.map(({ Icon, label }) => (
        <ShortcutTile key={label} icon={Icon} tabIndex={-1}>
          {label}
        </ShortcutTile>
      ))}
    </div>
  )
}

const BOLETOS: { cliente: string; valor: string; venc: string; status: string; tone: BadgeTone }[] =
  [
    {
      cliente: 'Atlas Comércio',
      valor: 'R$ 4.800,00',
      venc: '15/12',
      status: 'Pago',
      tone: 'sucesso',
    },
    { cliente: 'Nova Rota', valor: 'R$ 1.250,90', venc: '20/12', status: 'A vencer', tone: 'info' },
    { cliente: 'Ateliê Verde', valor: 'R$ 780,00', venc: '05/12', status: 'Vencido', tone: 'erro' },
  ]

function Cobranca() {
  return (
    <Panel title="Boletos emitidos">
      <ul className="flex flex-col divide-y divide-line-subtle">
        {BOLETOS.map((b) => (
          <li key={b.cliente} className="grid grid-cols-4 items-center gap-3 py-2 text-detail">
            <span className="text-content">{b.cliente}</span>
            <span className="text-content-secondary">Vence {b.venc}</span>
            <span className="text-content">{b.valor}</span>
            <Badge tone={b.tone} className="justify-self-end">
              {b.status}
            </Badge>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

const LANCAMENTOS = [
  { desc: 'Pix recebido · Atlas Comércio', valor: '+ R$ 4.800,00', in: true },
  { desc: 'Boleto pago · Energia', valor: '- R$ 612,40', in: false },
  { desc: 'TED enviada · Fornecedor', valor: '- R$ 2.300,00', in: false },
  { desc: 'Pix recebido · Nova Rota', valor: '+ R$ 1.250,90', in: true },
]

function Extrato() {
  return (
    <Panel title="Hoje">
      <ul className="flex flex-col divide-y divide-line-subtle">
        {LANCAMENTOS.map((l) => (
          <li key={l.desc} className="flex items-center gap-3 py-2 text-detail">
            {l.in ? (
              <ArrowDownLeft aria-hidden className="size-4 text-success" />
            ) : (
              <ArrowUpRight aria-hidden className="size-4 text-content-secondary" />
            )}
            <span className="flex-1 text-content">{l.desc}</span>
            <span className={l.in ? 'text-success' : 'text-content'}>{l.valor}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

const LIMITES = [
  { nome: 'Pix (dia)', usado: 35, texto: 'R$ 7.000 de R$ 20.000' },
  { nome: 'TED', usado: 60, texto: 'R$ 30.000 de R$ 50.000' },
  { nome: 'Boletos', usado: 15, texto: 'R$ 1.500 de R$ 10.000' },
]

function Limites() {
  return (
    <Panel title="Limites usados hoje">
      <ul className="flex flex-col gap-3">
        {LIMITES.map((l) => (
          <li key={l.nome} className="flex flex-col gap-1.5 text-detail">
            <div className="flex justify-between">
              <span className="text-content">{l.nome}</span>
              <span className="text-content-secondary">{l.texto}</span>
            </div>
            <span className="h-2 overflow-hidden rounded-full bg-surface-raised">
              <span className="block h-full bg-brand-fill" style={{ width: `${l.usado}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Faq() {
  return (
    <Accordion
      type="single"
      defaultValue="pix"
      sections={[
        {
          value: 'pix',
          title: 'Qual o horário do Pix?',
          content: 'O Pix funciona 24 horas, todos os dias.',
        },
        {
          value: 'limite',
          title: 'Como aumento meu limite?',
          content: 'Em Limites, peça o novo valor. A mudança vale em até 24 horas.',
        },
        {
          value: 'boleto',
          title: 'Quando o boleto pago aparece?',
          content: 'Em até 1 dia útil depois do pagamento.',
        },
      ]}
    />
  )
}

const CONTENT: Record<SectionId, () => ReactNode> = {
  home: Home,
  pix: Pix,
  cobranca: Cobranca,
  extrato: Extrato,
  limites: Limites,
  ajuda: Faq,
}

/** Prévia do portal com a marca, navegável entre Início, Pix, Cobrança, Extrato, Limites e FAQ. */
export function PortalMock({ onlyBackground = false }: { onlyBackground?: boolean }) {
  const [active, setActive] = useState<SectionId>('home')
  const section = SECTIONS.find((s) => s.id === active)!
  const Content = CONTENT[active]
  if (onlyBackground) {
    return (
      <div className="relative min-h-96 overflow-hidden rounded-lg border border-line-subtle shadow-card">
        <BrandBackdrop />
      </div>
    )
  }
  return (
    <div className="relative flex min-h-96 overflow-hidden rounded-lg border border-line-subtle text-content shadow-card">
      <BrandBackdrop />
      <nav
        aria-label="Menu da prévia"
        className="relative flex flex-col items-center gap-1 bg-surface px-2 py-3"
      >
        {SECTIONS.map((s) => (
          <SideNavItem
            key={s.id}
            icon={iconOf(s.id)}
            label={s.label}
            active={s.id === active}
            onClick={() => setActive(s.id)}
          />
        ))}
      </nav>
      <div className="relative flex min-w-0 flex-1 flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-3 border-b border-line-subtle pb-3">
          <BrandLogo className="h-7 max-w-32 object-contain" />
          <div className="flex items-center gap-3 text-content-secondary">
            <span className="hidden text-detail sm:inline">Saldo R$ 248.930,15</span>
            <Eye aria-hidden className="size-4" />
            <Bell aria-hidden className="size-4" />
          </div>
        </div>
        {active !== 'home' && <p className="text-subtitle text-content">{section.label}</p>}
        <Content />
      </div>
    </div>
  )
}
