import { Badge, type BadgeTone } from '@/components/feedback/Badge'
import type { ContratoCredito } from '@/servicos/contratos/credito'

const situacoes = {
  ativo: { texto: 'Ativo', tom: 'sucesso' },
  liquidado: { texto: 'Liquidado', tom: 'neutro' },
  'aguardando-aprovacao': { texto: 'Aguardando aprovação', tom: 'atencao' },
  'aguardando-assinaturas': { texto: 'Aguardando assinaturas', tom: 'atencao' },
  reprovado: { texto: 'Reprovado', tom: 'erro' },
} satisfies Record<ContratoCredito['status'], { texto: string; tom: BadgeTone }>

interface StatusContratoBadgeProps {
  status: ContratoCredito['status']
}

export function StatusContratoBadge({ status }: StatusContratoBadgeProps) {
  const { texto, tom } = situacoes[status]
  return <Badge tone={tom}>{texto}</Badge>
}
