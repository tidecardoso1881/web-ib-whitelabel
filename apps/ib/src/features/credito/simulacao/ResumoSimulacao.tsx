import { format, parseISO } from 'date-fns'
import { useHideValues } from '@/components/data/hideValues'
import { Money } from '@/components/data/Money'
import { formatarTaxa } from '@/features/credito/comum/calculoCredito'
import type { SimulacaoCredito } from '@/servicos/contratos/credito'

interface ResumoSimulacaoProps {
  simulacao: Pick<
    SimulacaoCredito,
    'parcela' | 'total' | 'taxaMensal' | 'taxaAnual' | 'cetAnual' | 'iof' | 'primeiroVencimento'
  >
}

export function ResumoSimulacao({ simulacao }: ResumoSimulacaoProps) {
  const oculto = useHideValues()
  const ocultoTexto = <span aria-label="Valor oculto">•••</span>
  const dados = [
    { rotulo: 'Parcela', valor: <Money value={simulacao.parcela} /> },
    { rotulo: 'Total a pagar', valor: <Money value={simulacao.total} /> },
    {
      rotulo: 'Taxa mensal',
      valor: oculto ? ocultoTexto : formatarTaxa(simulacao.taxaMensal, 'a.m.'),
    },
    {
      rotulo: 'Taxa anual',
      valor: oculto ? ocultoTexto : formatarTaxa(simulacao.taxaAnual, 'a.a.'),
    },
    { rotulo: 'CET anual', valor: oculto ? ocultoTexto : formatarTaxa(simulacao.cetAnual, 'a.a.') },
    { rotulo: 'IOF', valor: <Money value={simulacao.iof} /> },
    {
      rotulo: 'Primeiro vencimento',
      valor: format(parseISO(simulacao.primeiroVencimento), 'dd/MM/yyyy'),
    },
  ]
  return (
    <dl className="grid grid-cols-2 gap-4">
      {dados.map(({ rotulo, valor }) => (
        <div key={rotulo} className="min-w-0">
          <dt className="text-detail text-content-secondary">{rotulo}</dt>
          <dd className="text-body break-words text-content">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
