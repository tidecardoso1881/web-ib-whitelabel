import type { SelectOption } from './Select'

/** Opções de exemplo do catálogo de Campos. */
export const carteiras: SelectOption[] = [
  { value: '01', label: '01 - Carteira simples' },
  { value: '07', label: '07 - Carteira especial' },
  { value: '09', label: '09 - Carteira registrada' },
  { value: '12', label: '12 - Carteira descontada', disabled: true },
]
