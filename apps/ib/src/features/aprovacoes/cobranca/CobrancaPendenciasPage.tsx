import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import type { TipoPendencia } from '@/servicos/contratos/aprovacoes'
import { ListaPendencias } from '../comum/ListaPendencias'
import { useAprovacoes } from '../comum/useAprovacoes'

type TipoCobranca = Extract<TipoPendencia, 'Instrução de cobrança' | 'Troca de cedente'>

interface CobrancaPendenciasPageProps {
  conta: string
  tipo: TipoCobranca
}

const titulosVazios: Record<TipoCobranca, string> = {
  'Instrução de cobrança': 'Nenhuma instrução de cobrança pendente',
  'Troca de cedente': 'Nenhuma troca de cedente pendente',
}

export function CobrancaPendenciasPage({ conta, tipo }: CobrancaPendenciasPageProps) {
  const { dados, ...consulta } = useAprovacoes(conta, { status: 'pendente', tipo })

  return (
    <ConsultaEstado {...consulta}>
      <ListaPendencias conta={conta} pendencias={dados ?? []} tituloVazio={titulosVazios[tipo]} />
    </ConsultaEstado>
  )
}
