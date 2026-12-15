import { KeyRound, QrCode, UserCheck, UserX } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { BrandCard } from '@ib/ui/brand/BrandCard'
import { ChipGroup } from '@ib/ui/controls/ChipGroup'
import { CopyButton } from '@ib/ui/data/CopyButton'
import { Money } from '@ib/ui/data/Money'
import { EmptyState } from '@ib/ui/feedback/EmptyState'
import type { DadosConta, Movimento } from '../HomePage'
import { cn } from '@ib/ui/lib/cn'
import { devolverPixPath } from '@/features/pix/routes'

import type { Span } from '../layout'
import {
  Bars,
  Flow,
  GoButton,
  LineInput,
  Periods,
  RowAction,
  SearchPill,
  SectionTitle,
  ShareButton,
  Strip,
  StripList,
  Tag,
} from './parts'

type Canal = Movimento['canal']
type Periodo = keyof DadosConta['extrato']
type Curto = keyof DadosConta['resumoSaidas']
type LimiteLado = DadosConta['limites']['tipos']['Pix']['pj']

export interface WidgetProps {
  dados: DadosConta
  h: Span
  w: Span
}

const CURTO: { value: Curto; label: string }[] = [
  { value: '7', label: 'Últimos 7 dias' },
  { value: '15', label: '15' },
  { value: '30', label: '30' },
]

/* ---------------- Extrato ---------------- */

const PERIODOS: { value: Periodo; label: string }[] = [
  ...CURTO,
  { value: 'futuros', label: 'Futuros' },
]
const PERIODOS_LONGOS: { value: Periodo; label: string }[] = [
  { value: '7', label: 'Últimos 7 dias' },
  { value: '15', label: 'Últimos 15 dias' },
  { value: '30', label: 'Últimos 30 dias' },
  { value: 'futuros', label: 'Futuros' },
]
const CANAIS: Canal[] = ['Pix', 'TED', 'TEF', 'Pagamentos']
const vertical = 'flex-col gap-2 [&>*]:h-6 [&>*]:w-32 [&>*]:justify-center'

function Ring({ pct, small }: { pct: number; small?: boolean }) {
  return (
    <div
      aria-hidden
      className={cn('grid shrink-0 place-items-center rounded-full', small ? 'size-24' : 'size-32')}
      style={{
        background: `conic-gradient(var(--color-brand-primary) ${pct}%, var(--color-brand-secondary) 0)`,
      }}
    >
      <span
        className={cn(
          'grid place-content-center rounded-full bg-app text-center',
          small ? 'size-20' : 'size-28',
        )}
      >
        <span className="text-caption text-brand-primary">Entradas</span>
        <span className="text-subtitle">{pct}%</span>
      </span>
    </div>
  )
}

function Totais({ entradas, saidas }: { entradas: number; saidas: number }) {
  return (
    <dl className="flex flex-col gap-1">
      <dt className="text-detail font-bold">Entradas</dt>
      <dd className="text-body">
        <Money value={entradas} />
      </dd>
      <dt className="text-detail font-bold">Saídas</dt>
      <dd className="text-body">
        <Money value={saidas} />
      </dd>
    </dl>
  )
}

function Movimentos({
  titulo,
  items,
}: {
  titulo: string
  items: Pick<Movimento, 'id' | 'tipo' | 'contraparte' | 'valor' | 'acao'>[]
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-detail font-bold">{titulo}</h3>
      <ul className="flex flex-col gap-2 pl-2">
        {items.map((m) => (
          <li key={m.id} className="flex items-center gap-3">
            {/* A linha inteira abre o comprovante da transação. */}
            <Link
              to={`/banco/comprovante/${m.id}`}
              className="min-w-0 flex-1 rounded-sm leading-tight hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              <span className="block truncate text-detail text-brand-primary">{m.tipo}</span>
              <span className="block truncate text-detail">{m.contraparte}</span>
            </Link>
            <Flow value={m.valor} />
            <span className="w-7 shrink-0">
              {m.acao === 'devolver' ? (
                <RowAction
                  kind="devolver"
                  what={`${m.tipo}, ${m.contraparte}`}
                  area="extrato"
                  to={devolverPixPath(m.id)}
                />
              ) : (
                <RowAction
                  kind="comprovante"
                  what={`${m.tipo}, ${m.contraparte}`}
                  area="extrato"
                  to={`/banco/comprovante/${m.id}`}
                />
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function ExtratoWidget({ dados, h }: WidgetProps) {
  const [p, setP] = useState<Periodo>('7')
  const [canal, setCanal] = useState<string>('')
  const { entradas, saidas } = dados.extrato[p]
  const pct = entradas + saidas === 0 ? 0 : Math.round((entradas / (entradas + saidas)) * 100)
  const lista = dados.movimentos.filter((m) => !canal || m.canal === canal)
  const hoje = lista.filter((m) => m.dia === 'hoje').slice(0, h > 2 ? 6 : 4)
  const ontem = lista.filter((m) => m.dia === 'ontem').slice(0, 4)
  const futuros = dados.movimentosFuturos
    .filter(
      (m) =>
        !canal ||
        m.canal === canal ||
        (canal === 'Pagamentos' && m.canal !== 'Pix' && m.canal !== 'TED' && m.canal !== 'TEF'),
    )
    .slice(-6)
    .reverse()
  const data = (o: number) => {
    const d = new Date()
    d.setDate(d.getDate() + o)
    return d.toLocaleDateString('pt-BR')
  }

  if (h === 1)
    return (
      <>
        {/* Card largo: como no Figma, períodos em coluna. Card estreito (notebook): em linha. */}
        <div className="hidden items-center gap-5 @md:flex">
          <Periods
            label="Período do extrato"
            options={PERIODOS_LONGOS}
            value={p}
            onChange={setP}
            className={vertical}
          />
          <Ring pct={pct} />
          <Totais entradas={entradas} saidas={saidas} />
        </div>
        <div className="flex flex-col gap-3 @md:hidden">
          <Periods label="Período do extrato, curto" options={PERIODOS} value={p} onChange={setP} />
          <div className="flex items-center gap-4">
            <Ring pct={pct} small />
            <Totais entradas={entradas} saidas={saidas} />
          </div>
        </div>
      </>
    )
  return (
    <div className="flex flex-col gap-5">
      <Periods label="Período do extrato" options={PERIODOS} value={p} onChange={setP} />
      <div className="flex items-center gap-5">
        <ChipGroup
          label="Tipo de movimento"
          options={CANAIS.map((c) => ({ value: c, label: c }))}
          value={canal}
          onValueChange={setCanal}
          className={vertical}
        />
        <Ring pct={pct} />
        <Totais entradas={entradas} saidas={saidas} />
      </div>
      {p === 'futuros' ? (
        futuros.length ? (
          <Movimentos titulo="Próximas movimentações" items={futuros} />
        ) : (
          <p className="text-detail text-content-secondary">Nenhuma movimentação futura.</p>
        )
      ) : (
        <>
          {hoje.length > 0 && <Movimentos titulo={`Hoje, ${data(0)}`} items={hoje} />}
          {h > 2 && ontem.length > 0 && <Movimentos titulo={`Ontem, ${data(-1)}`} items={ontem} />}
          {hoje.length === 0 && (h < 3 || ontem.length === 0) && (
            <p className="text-detail text-content-secondary">
              {canal
                ? `Nenhum movimento de ${canal} nesses dias.`
                : 'Nenhuma movimentação nesses dias.'}
            </p>
          )}
        </>
      )}
    </div>
  )
}

/* ---------------- Pagar ---------------- */

export function PagarWidget({ dados, h }: WidgetProps) {
  const [aba, setAba] = useState<'aVencer' | 'vencidos'>('aVencer')
  const [p, setP] = useState<Curto>('7')
  const boletos = dados.dda[aba].slice(0, h > 2 ? 8 : 6)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end gap-3">
        <LineInput label="Linha digitável ou Pix copia e cola" />
        <GoButton label="Continuar o pagamento" to="/banco/em-breve/transferencias" />
      </div>
      <dl className="grid grid-cols-3 gap-2 text-detail">
        {['Valor a pagar', 'Vencimento', 'Beneficiário'].map((l, i) => (
          <div key={l} className={cn(i === 1 && 'text-center', i === 2 && 'text-right')}>
            <dt className="text-brand-primary">{l}</dt>
            <dd>-</dd>
          </div>
        ))}
      </dl>
      {h > 1 && (
        <section className="flex flex-col gap-3">
          <SectionTitle>DDA</SectionTitle>
          <ChipGroup
            label="Boletos no DDA"
            options={[
              { value: 'aVencer', label: 'A vencer' },
              { value: 'vencidos', label: 'Vencidos' },
            ]}
            value={aba}
            onValueChange={(v) => v && setAba(v as typeof aba)}
            className="gap-4 [&>*]:h-6 [&>*]:flex-1 [&>*]:justify-center"
          />
          <ul className="flex flex-col gap-2">
            {boletos.map((b) => (
              <li key={b.id} className="flex items-center gap-3 text-detail">
                <span className="min-w-0 flex-1 truncate">{b.beneficiario}</span>
                <span className="shrink-0">{b.vencimento}</span>
                <Money value={b.valor} className="w-24 shrink-0 text-right" />
                <RowAction
                  kind="seguir"
                  what={`boleto de ${b.beneficiario}`}
                  area="transferencias"
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      {h > 2 && (
        <section className="flex flex-col gap-3">
          <SectionTitle
            aside={
              <Periods
                label="Período dos pagamentos"
                options={CURTO}
                value={p}
                onChange={setP}
                className="w-56"
              />
            }
          >
            Resumo de pagamentos
          </SectionTitle>
          <StripList items={dados.resumoPagamentos[p]} />
        </section>
      )}
    </div>
  )
}

/* ---------------- Cartão da marca ---------------- */

export function BannerCartaoWidget() {
  return (
    <div className="flex h-full items-center gap-4">
      <BrandCard className="w-44 shrink-0 -rotate-6" />
      <div className="flex flex-1 flex-col items-end gap-2 text-right">
        <p className="text-label font-bold text-content">
          Segurança, praticidade e controle total dos seus gastos
        </p>
        <p className="text-caption text-content-secondary">
          Simplifique a gestão das suas finanças com nosso cartão de débito.
        </p>
        <Link
          to="/banco/em-breve/cartoes"
          className="rounded-md bg-brand-fill px-3 py-1.5 text-detail font-bold text-on-brand focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          Peça o seu
        </Link>
      </div>
    </div>
  )
}

/* ---------------- Cobrança ---------------- */

const COB: { value: Curto | 'total'; label: string }[] = [
  ...CURTO,
  { value: 'total', label: 'Total' },
]

function CobrancaBars({
  dados,
  emitidas,
}: {
  dados: NonNullable<DadosConta['cobranca']>
  emitidas: boolean
}) {
  const [p, setP] = useState<Curto | 'total'>('7')
  const c = dados.periodos[p]
  return (
    <div className="flex flex-col gap-4">
      <Periods label="Período da cobrança" options={COB} value={p} onChange={setP} />
      <Bars
        rows={[
          ...(emitidas ? [{ label: 'Emitidas', value: c.emitidas, tone: 'light' as const }] : []),
          { label: 'Pagos', value: c.pagos, tone: 'info' },
          { label: 'Vencidos', value: c.vencidos, tone: 'danger' },
          { label: 'Total a vencer', value: c.aVencer, tone: 'success', gapBefore: true },
        ]}
      />
    </div>
  )
}

const semCobranca = (
  <EmptyState size="compact" title="Nenhum boleto emitido">
    Emita o primeiro boleto em Cobrança.
  </EmptyState>
)

export function CobrancaWidget({ dados, h }: WidgetProps) {
  const c = dados.cobranca
  if (!c) return semCobranca
  return (
    <div className="flex flex-col gap-5">
      <CobrancaBars dados={c} emitidas={h > 1} />
      {h > 1 && (
        <section className="flex flex-col gap-2">
          <SectionTitle>Índices</SectionTitle>
          <dl className="grid grid-cols-3 gap-3 text-center text-detail">
            {[
              ['Liquidez', <Money key="l" value={c.indices.liquidez} />],
              ['Ticket médio', <Money key="t" value={c.indices.ticketMedio} />],
              ['PMR', `${c.indices.pmrDias} dias`],
            ].map(([l, v]) => (
              <div key={l as string} className="flex flex-col gap-1">
                <dt className="rounded-sm bg-surface-raised py-0.5">{l}</dt>
                <dd className="text-brand-primary">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {h > 1 && (
        <section className="flex flex-col gap-2">
          <SectionTitle>Inadimplência</SectionTitle>
          <ul className="flex flex-col gap-2">
            {c.inadimplencia.map((i) => (
              <li key={i.rotulo}>
                <Strip label={i.rotulo}>{i.pct}%</Strip>
              </li>
            ))}
          </ul>
        </section>
      )}
      {h > 2 && (
        <section className="flex flex-col gap-2">
          <SectionTitle>Posição da carteira</SectionTitle>
          <ul className="flex flex-col gap-2 text-detail">
            {[
              { rotulo: 'Posição anterior', ...c.carteira.anterior, destaque: true },
              ...c.carteira.linhas.map((l) => ({ ...l, data: '', destaque: false })),
              { rotulo: 'Posição atual', ...c.carteira.atual, destaque: true },
            ].map((l) => (
              <li
                key={l.rotulo}
                className={cn(
                  'grid grid-cols-[1fr_auto_auto] items-center gap-4',
                  l.destaque && 'font-bold text-brand-primary',
                )}
              >
                <span className="flex items-center justify-between rounded-sm bg-surface-raised px-3 py-1">
                  {l.rotulo}
                  {l.data && <span className="text-caption font-normal">{l.data}</span>}
                </span>
                <span className="w-10 text-center">{l.qtd}</span>
                <Money value={l.valor} className="w-28 text-right" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/* ---------------- Multicontas ---------------- */

function Semana({ dados }: { dados: DadosConta['multicontas']['semana'] }) {
  const max = Math.max(...dados.flatMap((d) => [d.entradas, d.saidas]))
  const x = (i: number) => (i / (dados.length - 1)) * 100
  const y = (v: number) => 46 - (v / max) * 42
  const path = (key: 'entradas' | 'saidas') =>
    dados.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ')
  const pico = dados.reduce((a, d, i) => (d.entradas > dados[a].entradas ? i : a), 0)
  return (
    <figure className="flex flex-col gap-1">
      <svg
        viewBox="0 0 100 50"
        preserveAspectRatio="none"
        className="h-20 w-full"
        role="img"
        aria-label="Entradas e saídas na semana"
      >
        {dados.map((_, i) => (
          <line
            key={i}
            x1={x(i)}
            x2={x(i)}
            y1="0"
            y2="50"
            stroke="var(--color-line-subtle)"
            strokeDasharray="1 1"
            strokeWidth="0.3"
          />
        ))}
        <path
          d={path('saidas')}
          fill="none"
          stroke="var(--color-brand-secondary)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={path('entradas')}
          fill="none"
          stroke="var(--color-brand-primary)"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <figcaption className="flex justify-between text-caption text-content-secondary">
        {dados.map((d, i) => (
          <span key={d.dia} className={cn(i === pico && 'font-bold text-brand-primary')}>
            {d.dia}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}

export function MulticontasWidget({ dados, h }: WidgetProps) {
  const m = dados.multicontas
  const [p, setP] = useState<Curto | '60'>('7')
  const [q, setQ] = useState<Curto>('7')
  const entradas = m.semana.reduce((a, d) => a + d.entradas, 0)
  const saidas = m.semana.reduce((a, d) => a + d.saidas, 0)
  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-label text-brand-primary">Saldo total</dt>
          <dd className="text-subtitle">
            <Money value={m.saldoTotal} />
          </dd>
        </div>
        <div>
          <dt className="text-label text-brand-primary">Total de contas</dt>
          <dd className="text-subtitle">{m.contas}</dd>
        </div>
      </dl>
      {h < 3 && (
        <Strip
          label={
            <span className="font-bold text-brand-primary">{m.agendadas} transações agendadas</span>
          }
        >
          <Money value={m.valorAgendado} />
        </Strip>
      )}
      {h > 2 && (
        <section className="flex flex-col gap-3">
          <Periods
            label="Período das contas"
            options={[...CURTO, { value: '60' as const, label: '60' }]}
            value={p}
            onChange={setP}
          />
          <Semana dados={m.semana} />
          <ul className="flex flex-wrap gap-2 text-caption">
            <li>
              <Tag className="gap-1 px-3 font-normal">
                Entradas <Money value={entradas} />
              </Tag>
            </li>
            <li>
              <Tag className="gap-1 px-3 font-normal">
                Saídas <Money value={saidas} />
              </Tag>
            </li>
            <li>
              <Tag className="gap-1 px-3 font-normal">
                Saldo <Money value={entradas - saidas} />
              </Tag>
            </li>
          </ul>
        </section>
      )}
      {h > 2 && (
        <section className="flex flex-col gap-3">
          <SectionTitle
            aside={
              <Periods
                label="Período das agendadas"
                options={[{ value: '7' as const, label: 'Próximos 7 dias' }, ...CURTO.slice(1)]}
                value={q}
                onChange={setQ}
                className="w-64"
              />
            }
          >
            Transações agendadas
          </SectionTitle>
          <StripList items={m.proximas[q]} />
        </section>
      )}
      {h > 1 && dados.cobranca && (
        <section className="flex flex-col gap-3">
          <SectionTitle>Cobrança</SectionTitle>
          <CobrancaBars dados={dados.cobranca} emitidas />
        </section>
      )}
    </div>
  )
}

/* ---------------- Limites ---------------- */

const TIPOS = ['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras'] as const

function Lado({ titulo, l, h }: { titulo: string; l: LimiteLado; h: Span }) {
  const porTransacao = (
    <>
      <p className="text-detail font-bold">Limite por transação</p>
      {h === 2 ? (
        <div className="grid grid-cols-2 gap-3">
          <Strip
            label={
              <UserCheck
                aria-label="Favorecidos cadastrados"
                className="size-4 text-brand-primary"
              />
            }
          >
            <Money value={l.cadastrados} />
          </Strip>
          <Strip
            label={
              <UserX
                aria-label="Favorecidos não cadastrados"
                className="size-4 text-brand-primary"
              />
            }
          >
            <Money value={l.naoCadastrados} />
          </Strip>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {[
            [UserCheck, 'Favorecidos cadastrados', l.cadastrados],
            [UserX, 'Favorecidos não cadastrados', l.naoCadastrados],
          ].map(([Icon, label, v]) => {
            const I = Icon as typeof UserCheck
            return (
              <li key={label as string} className="grid grid-cols-2 items-center gap-3 text-detail">
                <span className="flex items-center gap-2 font-bold text-brand-primary">
                  <I aria-hidden className="size-4" />
                  {label as string}
                </span>
                <Strip label="">
                  <Money value={v as number} />
                </Strip>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-detail font-bold text-brand-primary">{titulo}</h3>
      <div className={cn('gap-3', h === 2 ? 'grid grid-cols-2' : 'flex flex-col gap-2')}>
        <Strip label={<b>Total</b>}>
          <Money value={l.total} />
        </Strip>
        <Strip label={<b>Disponível</b>}>
          <Money value={l.disponivel} />
        </Strip>
      </div>
      {porTransacao}
    </section>
  )
}

export function LimitesWidget({ dados, h }: WidgetProps) {
  const [t, setT] = useState<(typeof TIPOS)[number]>('Pix')
  const l = dados.limites.tipos[t]
  return (
    <div className={cn('flex flex-col', h > 2 ? 'gap-7' : 'gap-5')}>
      <ChipGroup
        label="Tipo de limite"
        options={TIPOS.map((v) => ({ value: v, label: v }))}
        value={t}
        onValueChange={(v) => v && setT(v as typeof t)}
        className="flex-wrap gap-2 [&>*]:h-6 [&>*]:px-3"
      />
      {h === 1 ? (
        <ul className="flex flex-col gap-2 text-detail">
          {[
            ['Pessoa jurídica', l.pj.disponivel],
            ['Pessoa física', l.pf.disponivel],
          ].map(([label, v]) => (
            <li key={label} className="grid grid-cols-[8rem_1fr] items-center gap-3">
              <span>{label}</span>
              <Strip label="">
                <Money value={v as number} />
              </Strip>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <Lado titulo="Pessoa jurídica" l={l.pj} h={h} />
          <Lado titulo="Pessoa física" l={l.pf} h={h} />
          <section className="flex flex-col gap-2">
            <h3 className="text-detail text-brand-primary">Horários</h3>
            {dados.limites.horarios.map((x) => (
              <Strip key={x.rotulo} label={<b>{x.rotulo}</b>}>
                {x.faixa}
              </Strip>
            ))}
          </section>
        </>
      )}
    </div>
  )
}

/* ---------------- Transferir ---------------- */

export function TransferirWidget({ dados, h }: WidgetProps) {
  const [p, setP] = useState<Curto>('7')
  return (
    <div className="flex flex-col gap-5">
      <SearchPill label="Buscar favorecido cadastrado" />
      <div className="flex items-end gap-3">
        <LineInput label="Valor" placeholder="R$ 0,00" />
        <LineInput label="Data" />
        <GoButton label="Continuar a transferência" />
      </div>
      {h > 1 && (
        <section className="flex flex-col gap-2">
          <SectionTitle aside={<span className="pr-12 text-caption text-brand-primary">R$</span>}>
            Últimas transferências
          </SectionTitle>
          <ul className="flex flex-col gap-1.5">
            {dados.transferencias.slice(0, h > 2 ? 8 : 7).map((t) => (
              <li key={t.id} className="flex items-center gap-3 text-detail">
                <Tag>{t.canal}</Tag>
                <span className="min-w-0 flex-1 truncate">{t.para}</span>
                <Flow value={t.valor} />
                <RowAction
                  kind="repetir"
                  what={`${t.canal} para ${t.para}`}
                  area="transferencias"
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      {h > 2 && (
        <section className="flex flex-col gap-2">
          <SectionTitle
            aside={
              <Periods
                label="Período das saídas"
                options={CURTO}
                value={p}
                onChange={setP}
                className="w-56"
              />
            }
          >
            Resumo de saídas
          </SectionTitle>
          <StripList items={dados.resumoSaidas[p]} />
        </section>
      )}
    </div>
  )
}

/* ---------------- Pix ---------------- */

function QrBox({ small }: { small?: boolean }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-sm bg-light text-content-on-light',
        small ? 'size-20' : 'size-24',
      )}
    >
      <QrCode aria-hidden className={small ? 'size-16' : 'size-20'} />
    </span>
  )
}

function Acoes({ text, label }: { text: string; label: string }) {
  return (
    <span className="flex shrink-0 items-center">
      <CopyButton text={text} label={label} />
      <ShareButton text={text} label={label} />
    </span>
  )
}

export function PixWidget({ dados, h }: WidgetProps) {
  const [p, setP] = useState<Curto | '60'>('7')
  const qr = `QR code estático, CNPJ ${dados.pix.cnpj}`
  if (h === 1)
    return (
      <>
        <div className="flex flex-col gap-3 @md:hidden">
          <div className="flex gap-3">
            <QrBox small />
            <div className="flex min-w-0 flex-1 flex-col text-detail">
              <p className="text-brand-primary">QR code estático</p>
              <p className="truncate">
                <b>CNPJ</b> {dados.pix.cnpj}
              </p>
              <p>Sem valor definido</p>
              <Acoes text={dados.pix.cnpj} label="QR code estático" />
            </div>
          </div>
          <ul className="flex flex-wrap gap-x-3 gap-y-1" aria-label="Minhas chaves">
            {dados.pix.chaves.map((c) => (
              <li key={c.tipo} className="flex items-center">
                <Tag className="min-w-0">{c.tipo}</Tag>
                <CopyButton text={c.valor} label={`chave ${c.tipo}`} />
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden gap-4 @md:flex">
          <QrBox />
          <div className="flex min-w-0 flex-1 flex-col gap-1 text-detail">
            <p className="text-brand-primary">QR code estático</p>
            <p className="font-bold">CNPJ</p>
            <p className="truncate">{dados.pix.cnpj}</p>
            <p>Sem valor definido</p>
            <Acoes text={dados.pix.cnpj} label="QR code estático" />
          </div>
          <ul className="flex shrink-0 flex-col gap-1.5" aria-label="Minhas chaves">
            <li className="text-detail text-brand-primary" aria-hidden>
              Minhas chaves
            </li>
            {dados.pix.chaves.map((c) => (
              <li key={c.tipo} className="flex items-center gap-1">
                <Tag className="min-w-18">{c.tipo}</Tag>
                <Acoes text={c.valor} label={`chave ${c.tipo}`} />
              </li>
            ))}
          </ul>
        </div>
      </>
    )
  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-4">
        <QrBox />
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-detail">
          <p className="text-brand-primary">QR code estático</p>
          <p>Sem valor definido</p>
          <p className="font-bold">CNPJ</p>
          <p className="flex items-center gap-1">
            <span className="truncate">{dados.pix.cnpj}</span>
            <Acoes text={dados.pix.cnpj} label={qr} />
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Link
            to="/banco/em-breve/pix"
            aria-label="Minhas chaves Pix"
            className="flex size-8 items-center justify-center rounded-md border border-brand-primary hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            <KeyRound aria-hidden className="size-4" />
          </Link>
          <Link
            to="/banco/em-breve/pix"
            aria-label="Gerar QR code"
            className="flex size-8 items-center justify-center rounded-md border border-brand-primary hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            <QrCode aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
      <section className="flex flex-col gap-2">
        <SectionTitle>Últimos QR codes gerados</SectionTitle>
        <ul className="flex flex-col gap-2">
          {dados.pix.qrcodes.map((q) => (
            <li key={q.id} className="flex items-center gap-2">
              <Strip label={q.tipo} className="flex-1">
                <Money value={q.valor} />
              </Strip>
              <Acoes text={`${q.tipo} ${q.valor}`} label={`QR code ${q.tipo}`} />
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-2">
        <SectionTitle>Minhas chaves</SectionTitle>
        <ul className="flex flex-col gap-2">
          {dados.pix.chaves.map((c) => (
            <li key={c.tipo} className="flex items-center gap-2">
              <Strip label={c.tipo} className="flex-1">
                {c.valor}
              </Strip>
              <Acoes text={c.valor} label={`chave ${c.tipo}`} />
            </li>
          ))}
        </ul>
      </section>
      {h > 2 && (
        <section className="flex flex-col gap-3">
          <SectionTitle>Resumo de transações</SectionTitle>
          <Periods
            label="Período do Pix"
            options={[...CURTO, { value: '60' as const, label: '60' }]}
            value={p}
            onChange={setP}
          />
          <StripList items={dados.pix.resumo[p]} />
        </section>
      )}
    </div>
  )
}

/* ---------------- Aprovações ---------------- */

export function AprovacoesWidget({ dados }: WidgetProps) {
  if (dados.aprovacoes.length === 0)
    return (
      <EmptyState size="compact" title="Nada para aprovar">
        Quando alguém pedir uma aprovação, ela aparece aqui.
      </EmptyState>
    )
  return (
    <ul className="flex flex-col gap-2">
      {dados.aprovacoes.map((a) => (
        <li key={a.tipo}>
          <Strip label={a.tipo}>
            <b>
              {a.pendentes.toLocaleString('pt-BR')} {a.pendentes === 1 ? 'pendente' : 'pendentes'}
            </b>
          </Strip>
        </li>
      ))}
    </ul>
  )
}
