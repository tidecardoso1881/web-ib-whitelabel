import { CircleCheck, CircleX, Lock, Truck } from 'lucide-react'
import { Badge } from '@/components/feedback/Badge'
import { SITUACAO_LABEL, type SituacaoCartao } from '@/servicos/contratos/cartoes'

const ESTILO = {
  ativo: { tone: 'sucesso', icon: CircleCheck },
  bloqueado: { tone: 'erro', icon: Lock },
  'a-caminho': { tone: 'info', icon: Truck },
  cancelado: { tone: 'neutro', icon: CircleX },
} as const

/** Situação do cartão com ícone e texto (nunca só cor). */
export function SituacaoBadge({ situacao }: { situacao: SituacaoCartao }) {
  const { tone, icon } = ESTILO[situacao]
  return (
    <Badge tone={tone} icon={icon}>
      {SITUACAO_LABEL[situacao]}
    </Badge>
  )
}
