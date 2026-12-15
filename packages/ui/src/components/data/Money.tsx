import { cn } from '@ib/ui/lib/cn'
import { useHideValues } from './hideValues'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const plain = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Formata em reais, como "R$ 1.234,56". */
export const formatBRL = (value: number) => brl.format(value)

export interface MoneyProps {
  value: number
  className?: string
  /** Sem o "R$", para listas em que a coluna já diz a moeda (ex.: "-5.200,00"). */
  bare?: boolean
}

/**
 * Valor em dinheiro do banco. Toda tela usa este componente, então "Ocultar valores"
 * esconde todos de uma vez: aparece "R$ •••" e o leitor de tela diz "Valor oculto".
 */
export function Money({ value, className, bare }: MoneyProps) {
  const hidden = useHideValues()
  if (hidden) {
    return (
      <span aria-label="Valor oculto" className={cn('tabular-nums', className)}>
        {bare ? '•••' : 'R$ •••'}
      </span>
    )
  }
  return (
    <span className={cn('tabular-nums', className)}>
      {bare ? plain.format(value) : formatBRL(value)}
    </span>
  )
}
