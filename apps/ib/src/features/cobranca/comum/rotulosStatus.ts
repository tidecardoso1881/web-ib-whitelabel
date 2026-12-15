import type { StatusBoleto } from '@ib/contratos/cobranca'

export const rotulosStatus: Record<StatusBoleto, string> = {
  'a-vencer': 'A vencer',
  vencido: 'Vencido',
  pago: 'Pago',
  protestado: 'Protestado',
  negativado: 'Negativado',
  negociado: 'Negociado',
  cancelado: 'Cancelado',
}
