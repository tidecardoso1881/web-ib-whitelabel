/** Máscara de dinheiro enquanto a pessoa digita: só números, vira "1.234,56". */
export function maskValor(text: string): string {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11)
  if (!digits) return ''
  const cents = digits.padStart(3, '0')
  const int = cents.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${int},${cents.slice(-2)}`
}

/** Valor em reais de um texto com máscara ("1.234,56" vira 1234.56). */
export const parseValor = (text: string) => {
  const digits = text.replace(/\D/g, '')
  return digits ? Number(digits) / 100 : 0
}

/** Valor em reais para dentro do campo com máscara. */
export const valorParaCampo = (v: number) => maskValor(Math.round(v * 100).toString())

/** "2026-12-20" vira "20/12/2026" (sem passar por fuso). */
export const dataBR = (iso: string) => iso.split('-').reverse().join('/')
