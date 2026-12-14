import { Money } from '@/components/data/Money'
import { dataBoleto } from '@/features/cobranca/comum/regrasBoleto'
import type { DadosEmissaoBoleto } from '@/servicos/contratos/cobranca'

interface ParcelasEmissaoProps {
  titulos: DadosEmissaoBoleto[]
  rotulo: string
}

export function ParcelasEmissao({ titulos, rotulo }: ParcelasEmissaoProps) {
  return (
    <section aria-label={rotulo} className="grid gap-2">
      <h3 className="text-subtitle">{rotulo}</h3>
      <ol className="divide-y divide-line-subtle rounded-md border border-line-subtle bg-surface-raised">
        {titulos.map(({ vencimento, valor }, indice) => (
          <li
            key={vencimento}
            className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-detail"
          >
            <span>
              {titulos[0]?.tipo === 'parcelado' ? 'Parcela' : 'Boleto'} {indice + 1} de{' '}
              {titulos.length}
            </span>
            <time dateTime={vencimento}>{dataBoleto(vencimento)}</time>
            <Money value={valor} />
          </li>
        ))}
      </ol>
    </section>
  )
}
