import type { ReactNode } from 'react'
import { Money } from '@/components/data/Money'
import type { ResumoCartoes as Resumo } from '@/servicos/contratos/cartoes'
import { dataBR } from './valor'

function Indicador({
  titulo,
  children,
  nota,
}: {
  titulo: string
  children: ReactNode
  nota?: string
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-lg border border-line-subtle bg-surface p-5">
      <dt className="text-detail text-content-secondary">{titulo}</dt>
      <dd className="text-subtitle font-bold text-content">{children}</dd>
      {nota && <dd className="text-caption text-content-secondary">{nota}</dd>}
    </div>
  )
}

/** Limite total, usado, disponível e fatura atual da empresa. */
export function ResumoCartoes({ resumo }: { resumo: Resumo }) {
  return (
    <section aria-label="Resumo dos cartões">
      <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Indicador titulo="Limite total">
          <Money value={resumo.limiteTotal} />
        </Indicador>
        <Indicador titulo="Usado">
          <Money value={resumo.usado} />
        </Indicador>
        <Indicador titulo="Disponível">
          <Money value={resumo.disponivel} />
        </Indicador>
        <Indicador titulo="Fatura atual" nota={`Vence em ${dataBR(resumo.fatura.vencimento)}`}>
          <Money value={resumo.fatura.valor} />
        </Indicador>
      </dl>
    </section>
  )
}
