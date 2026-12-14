import { CircleCheckBig, List, SlidersVertical } from 'lucide-react'
import { Link } from 'react-router'
import { Money } from '@/components/data/Money'
import { resumoPix, type PixDados } from '@/demo/pix'
import { PixCard, pixLinkButton } from '../components/PixCard'
import { OUTRAS_AREAS, PIX_FEATURES } from '../routes'

/** Resumo das transações dos últimos 30 dias, com os agendados que ainda vão sair. */
export function ResumoCard({ dados }: { dados: PixDados }) {
  const r = resumoPix(dados, '1M')
  const linhas = [
    { label: `${r.recebidos.qtd} Pix recebidos`, valor: r.recebidos.valor },
    { label: `${r.enviados.qtd} Pix enviados`, valor: r.enviados.valor },
    {
      label: `${r.agendados.qtd} Pix agendados`,
      valor: r.agendados.valor,
      to: PIX_FEATURES.agendado.path,
    },
  ]
  return (
    <PixCard
      title="Resumo das transações"
      description="Últimos 30 dias e agendados a enviar."
      actions={
        <Link to={OUTRAS_AREAS.extratoPix} className={pixLinkButton}>
          <List aria-hidden className="size-4" />
          Ver extrato Pix
        </Link>
      }
    >
      <ul className="flex flex-col divide-y divide-line-subtle">
        {linhas.map((l) => (
          <li key={l.label} className="flex items-center justify-between gap-4 py-2.5 text-body">
            {l.to ? (
              <Link
                to={l.to}
                className="text-content underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
              >
                {l.label}
              </Link>
            ) : (
              <span className="text-content">{l.label}</span>
            )}
            <Money value={l.valor} className="font-bold text-content" />
          </li>
        ))}
      </ul>
    </PixCard>
  )
}

export function AprovacoesCard({ dados }: { dados: PixDados }) {
  const n = dados.aprovacoesPendentes
  return (
    <PixCard
      title="Aprovações"
      actions={
        <Link to={OUTRAS_AREAS.aprovacoes} className={pixLinkButton}>
          <CircleCheckBig aria-hidden className="size-4" />
          Ir para aprovações
        </Link>
      }
    >
      <p className="text-body text-content-secondary">
        {n === 1
          ? 'Você tem 1 transação aguardando sua aprovação.'
          : `Você tem ${n} transações aguardando sua aprovação.`}
      </p>
    </PixCard>
  )
}

export function LimitesCard({ dados }: { dados: PixDados }) {
  const { limites } = dados
  return (
    <PixCard
      title="Limites disponíveis"
      description={`${limites.periodo} | ${limites.faixa}`}
      actions={
        <Link to={OUTRAS_AREAS.limites} className={pixLinkButton}>
          <SlidersVertical aria-hidden className="size-4" />
          Gerir limites da conta
        </Link>
      }
    >
      <dl className="flex flex-col divide-y divide-line-subtle">
        {(
          [
            ['Pessoa jurídica', limites.pj],
            ['Pessoa física', limites.pf],
          ] as const
        ).map(([label, l]) => (
          <div key={label} className="flex items-center justify-between gap-4 py-2.5 text-body">
            <dt className="text-content">{label}</dt>
            <dd className="text-right">
              <Money value={l.disponivel} className="font-bold text-content" />
              <span className="block text-caption text-content-secondary">
                de <Money value={l.total} />
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </PixCard>
  )
}
