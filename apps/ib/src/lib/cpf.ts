/** Só os números de um texto. */
export const onlyDigits = (text: string) => text.replace(/\D/g, '')

/** Máscara 000.000.000-00 enquanto a pessoa digita (até 11 números). */
export function maskCpf(text: string): string {
  const d = onlyDigits(text).slice(0, 11)
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2')
}

/** Confere os dígitos verificadores do CPF. Recusa sequências repetidas (111.111.111-11). */
export function isValidCpf(text: string): boolean {
  const d = onlyDigits(text)
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false
  const digit = (len: number) => {
    let sum = 0
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i)
    const rest = (sum * 10) % 11
    return rest === 10 ? 0 : rest
  }
  return digit(9) === Number(d[9]) && digit(10) === Number(d[10])
}
