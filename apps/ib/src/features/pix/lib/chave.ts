import { celularDigits, type ChaveTipo } from '@ib/contratos/chavePix'
import { maskCpf, onlyDigits } from '@/lib/cpf'

export { detectChaveTipo, isValidChave, isValidCnpj, type ChaveTipo } from '@ib/contratos/chavePix'

export const CHAVE_LABEL: Record<ChaveTipo, string> = {
  cnpj: 'CNPJ',
  cpf: 'CPF',
  email: 'E-mail',
  celular: 'Celular',
  aleatoria: 'Aleatória',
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
