import { cn } from '@/lib/cn'
import { useHideValues } from './hideValues'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** Formata em reais, como "R$ 1.234,56". */
export const formatBRL = (value: number) => brl.format(value)

export interface MoneyProps {
  value: number
  className?: string
}

/**
 * Valor em dinheiro do banco. Toda tela usa este componente, então "Ocultar valores"
 * esconde todos de uma vez: aparece "R$ •••" e o leitor de tela diz "Valor oculto".
 */
export function Money({ value, className }: MoneyProps) {
  const hidden = useHideValues()
  if (hidden) {
    return (
      <span aria-label="Valor oculto" className={cn('tabular-nums', className)}>
        R$ •••
      </span>
    )
  }
  return <span className={cn('tabular-nums', className)}>{formatBRL(value)}</span>
}
