import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Money } from '@/components/data/Money'
import { Alert } from '@/components/feedback/Alert'
import type { ResultadoTransferencia } from '@/servicos/contratos/transferencias'
import { comprovanteTransferenciaPath } from './rotas'

interface ResultadoTransferenciaCardProps {
  resultado: ResultadoTransferencia
  canal: 'TED' | 'TEF'
  children?: ReactNode
}

export function ResultadoTransferenciaCard({
  resultado,
  canal,
  children,
}: ResultadoTransferenciaCardProps) {
  if (resultado.tipo === 'aprovacao') {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="info" title="Enviado para aprovação">
          Acompanhe a solicitação em Aprovações.
        </Alert>
        {children}
      </div>
    )
  }

  const lancamento = resultado.lancamento
  const titulo = `${canal} ${lancamento.status === 'futuro' ? 'agendada' : 'realizada'}`
  return (
    <section className="flex max-w-3xl flex-col gap-4 rounded-lg bg-surface p-6 shadow-card">
      <Alert tone="sucesso" title={titulo}>
        <Money value={Math.abs(lancamento.valor)} />
      </Alert>
      <Link
        to={comprovanteTransferenciaPath(lancamento.id)}
        className="inline-flex w-fit items-center gap-2 rounded-sm text-label text-brand-primary underline focus-visible:outline-2 focus-visible:outline-line-focus"
      >
        Ver comprovante <ArrowRight aria-hidden className="size-4" />
      </Link>
      {children}
    </section>
  )
}
