import { isValidCnpj } from './chavePix.ts'
import { isValidCpf, onlyDigits } from './cpf.ts'

/** Verifica o dia da semana de uma data ISO sem depender do fuso horário. */
export function diaUtil(data: string) {
  const dia = new Date(data).getUTCDay()
  return dia >= 1 && dia <= 5
}

export function documentoPagadorValido(texto: string) {
  if (!/^[\d./-]+$/.test(texto)) return false
  const numero = onlyDigits(texto)
  return numero.length === 11 ? isValidCpf(numero) : isValidCnpj(numero)
}
