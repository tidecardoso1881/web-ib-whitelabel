import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  formatISO,
  isWeekend,
  parseISO,
} from 'date-fns'

export { diaUtil, documentoPagadorValido } from '@ib/contratos/regrasBoleto'

export const dataIso = (data = new Date()) => formatISO(data, { representation: 'date' })
export const dataBoleto = (data: string) => parseISO(data).toLocaleDateString('pt-BR')

function ajustarDiaUtil(data: Date) {
  while (isWeekend(data)) data = addDays(data, 1)
  return dataIso(data)
}

export function vencimentosMensais(primeiro: string, quantidade: number) {
  const inicio = parseISO(primeiro)
  return Array.from({ length: quantidade }, (_, mes) => ajustarDiaUtil(addMonths(inicio, mes)))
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
