import { parseValor } from '@/features/pix/pagar/pagar'

/** Aceita reais inteiros ou com centavos no formato brasileiro. */
export function valorCredito(texto: string): number | undefined {
  const entrada = texto.trim()
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(entrada)) return undefined
  const [reais, centavos = ''] = entrada.split(',')
  return parseValor(`${reais}${centavos.padEnd(2, '0')}`)
}
