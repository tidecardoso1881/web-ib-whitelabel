import { isValidCpf, onlyDigits } from './cpf.ts'

/** Tipos de chave Pix aceitos pelo Banco Central. */
export type ChaveTipo = 'cnpj' | 'cpf' | 'email' | 'celular' | 'aleatoria'

/** Confere os dígitos verificadores do CNPJ. Recusa sequências repetidas. */
export function isValidCnpj(text: string): boolean {
  const d = onlyDigits(text)
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false
  const digit = (len: number) => {
    const weights =
      len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const sum = weights.reduce((acc, w, i) => acc + Number(d[i]) * w, 0)
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }
  return digit(12) === Number(d[12]) && digit(13) === Number(d[13])
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function celularDigits(text: string) {
  let d = onlyDigits(text)
  if (d.length === 13 && d.startsWith('55')) d = d.slice(2)
  return d
}

/** Só números e os separadores de máscara: "Pedido 123.456.789-09" não é chave. */
const NUMERIC = /^[\d.\-/()\s+]+$/
const numeric = (text: string) => NUMERIC.test(text.trim())

const isCelular = (text: string) => numeric(text) && /^[1-9]{2}9\d{8}$/.test(celularDigits(text))

/** Confere se o valor é uma chave válida do tipo informado. */
export function isValidChave(tipo: ChaveTipo, valor: string): boolean {
  const v = valor.trim()
  switch (tipo) {
    case 'cpf':
      return numeric(v) && isValidCpf(v)
    case 'cnpj':
      return numeric(v) && isValidCnpj(v)
    case 'email':
      return v.length <= 77 && EMAIL.test(v)
    case 'celular':
      return isCelular(v)
    case 'aleatoria':
      return UUID.test(v)
  }
}

/**
 * Descobre o tipo da chave pelo que foi digitado, como os apps de banco fazem.
 * Um número de 11 dígitos é CPF quando os dígitos conferem; senão, celular.
 */
export function detectChaveTipo(valor: string): ChaveTipo | null {
  const v = valor.trim()
  if (!v) return null
  if (v.includes('@')) return isValidChave('email', v) ? 'email' : null
  if (UUID.test(v)) return 'aleatoria'
  if (isValidChave('cpf', v)) return 'cpf'
  if (isValidChave('cnpj', v)) return 'cnpj'
  if (isCelular(v)) return 'celular'
  return null
}
