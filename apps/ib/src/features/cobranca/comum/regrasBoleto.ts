import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  formatISO,
  isWeekend,
  parseISO,
} from 'date-fns'
import { isValidCpf, onlyDigits } from '@/lib/cpf'

export const dataIso = (data = new Date()) => formatISO(data, { representation: 'date' })
export const dataBoleto = (data: string) => parseISO(data).toLocaleDateString('pt-BR')
export const diaUtil = (data: string) => !isWeekend(parseISO(data))

function ajustarDiaUtil(data: Date) {
  while (isWeekend(data)) data = addDays(data, 1)
  return dataIso(data)
}

export function vencimentosMensais(primeiro: string, quantidade: number) {
  const inicio = parseISO(primeiro)
  return Array.from({ length: quantidade }, (_, mes) => ajustarDiaUtil(addMonths(inicio, mes)))
}

export function documentoPagadorValido(texto: string) {
  if (!/^[\d./-]+$/.test(texto)) return false
  const numero = onlyDigits(texto)
  if (numero.length === 11) return isValidCpf(numero)
  if (numero.length !== 14 || /^(\d)\1+$/.test(numero)) return false
  const dv = (base: string) => {
    const resto =
      [...base].reverse().reduce((soma, n, i) => soma + Number(n) * (2 + (i % 8)), 0) % 11
    return resto < 2 ? 0 : 11 - resto
  }
  return (
    dv(numero.slice(0, 12)) === Number(numero[12]) && dv(numero.slice(0, 13)) === Number(numero[13])
  )
}

export function calcularValorBoleto(
  valor: number,
  vencimento: string,
  encargos: { juros: number; multa: number; desconto: number; descontoAte?: string },
  pagamento = dataIso(),
) {
  const atraso = differenceInCalendarDays(parseISO(pagamento), parseISO(vencimento))
  const percentual =
    atraso > 0
      ? encargos.multa + (encargos.juros * atraso) / 30
      : encargos.descontoAte && pagamento <= encargos.descontoAte
        ? -encargos.desconto
        : 0
  return Math.round(valor * (100 + percentual)) / 100
}
