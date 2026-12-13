const MAX_DIGITOS = 12

/** Deixa só os dígitos e formata como dinheiro digitado da direita para a esquerda ("1.234,56"). */
export function mascararDinheiro(texto: string): string {
  const digitos = texto.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_DIGITOS)
  if (!digitos) return ''
  const centavos = digitos.padStart(3, '0')
  const inteiro = centavos.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${inteiro},${centavos.slice(-2)}`
}

/** "1.234,56" vira 1234.56; texto vazio vira 0. */
export function lerDinheiro(texto: string): number {
  const digitos = texto.replace(/\D/g, '')
  return digitos ? Number(digitos) / 100 : 0
}

/** Número vira o texto do campo ("1.234,56"). */
export function textoDoValor(valor: number): string {
  return mascararDinheiro(String(Math.round(valor * 100)))
}
