import { isValidCpf, maskCpf, onlyDigits } from '@/lib/cpf'

/** Tipos de chave Pix aceitos pelo Banco Central. */
export type ChaveTipo = 'cnpj' | 'cpf' | 'email' | 'celular' | 'aleatoria'

export const CHAVE_LABEL: Record<ChaveTipo, string> = {
  cnpj: 'CNPJ',
  cpf: 'CPF',
  email: 'E-mail',
  celular: 'Celular',
  aleatoria: 'Aleatória',
}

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

export function maskCnpj(text: string): string {
  const d = onlyDigits(text).slice(0, 14)
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

/** Celular com DDD: (11) 98765-4321. Aceita com ou sem +55. */
export function maskCelular(text: string): string {
  let d = onlyDigits(text)
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2)
  d = d.slice(0, 11)
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2')
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function celularDigits(text: string) {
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

/** Mostra a chave com a máscara do tipo (CPF, CNPJ e celular); e-mail e aleatória ficam iguais. */
export function formatChave(tipo: ChaveTipo, valor: string): string {
  switch (tipo) {
    case 'cpf':
      return maskCpf(valor)
    case 'cnpj':
      return maskCnpj(valor)
    case 'celular':
      return maskCelular(valor)
    default:
      return valor.trim()
  }
}

/** Valor da chave como vai no QR Code e na API: só números, +55 no celular, e-mail minúsculo. */
export function normalizeChave(tipo: ChaveTipo, valor: string): string {
  switch (tipo) {
    case 'cpf':
    case 'cnpj':
      return onlyDigits(valor)
    case 'celular':
      return `+55${celularDigits(valor)}`
    case 'email':
      return valor.trim().toLowerCase()
    case 'aleatoria':
      return valor.trim().toLowerCase()
  }
}

/** Esconde o meio do CPF de terceiros, como no comprovante: ***.456.789-** */
export function maskDocumentoTerceiro(documento: string): string {
  const d = onlyDigits(documento)
  if (d.length === 11) return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`
  if (d.length === 14) return maskCnpj(d)
  return documento
}

/** Tipo e valor da chave num texto só: "CNPJ | 98.765.432/0001-98". */
export const chaveResumo = (tipo: ChaveTipo, valor: string) => `${CHAVE_LABEL[tipo]} | ${valor}`
