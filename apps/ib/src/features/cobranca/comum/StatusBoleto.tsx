import { Badge, type BadgeTone } from '@/components/feedback/Badge'
import type { StatusBoleto as Status } from '@/servicos/contratos/cobranca'
import { rotulosStatus } from './rotulosStatus'

const tons: Partial<Record<Status, BadgeTone>> = {
  pago: 'sucesso',
  vencido: 'atencao',
  protestado: 'erro',
  negativado: 'erro',
}

interface StatusBoletoProps {
  status: Status
}

export function StatusBoleto({ status }: StatusBoletoProps) {
  return <Badge tone={tons[status]}>{rotulosStatus[status]}</Badge>
}
