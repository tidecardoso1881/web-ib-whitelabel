import {
  addMonths,
  differenceInCalendarDays,
  differenceInMonths,
  format,
  parseISO,
  startOfDay,
} from 'date-fns'
import type { CarenciaCredito, ParcelaCredito } from '@/servicos/contratos/credito'

interface ParametrosCredito {
  valor: number
  prazo: number
  carencia: CarenciaCredito
  taxaMensal: number
  data: Date
}

const arredondar = (valor: number) => Math.round(valor * 100) / 100

/** Meses de `inicio` até `fim`: os inteiros mais a fração do resto em meses de 30 dias. Nunca negativo. */
function mesesEntre(inicio: Date, fim: Date) {
  const de = startOfDay(inicio)
  const ate = startOfDay(fim)
  const inteiros = Math.max(0, differenceInMonths(ate, de))
  const resto = Math.max(0, differenceInCalendarDays(ate, addMonths(de, inteiros)))
  return inteiros + resto / 30
}

/**
 * Valor presente das parcelas na data da antecipação: cada parcela é descontada pelos meses que
 * faltam até o seu vencimento (com carência, a primeira não está a um mês). Parcela vencida não leva desconto.
 */
export function anteciparParcelas(
  parcelas: readonly ParcelaCredito[],
  taxaMensal: number,
  dataAntecipacao: Date = new Date(),
) {
  const total = arredondar(parcelas.reduce((soma, parcela) => soma + parcela.valor, 0))
  const valorPresente = arredondar(
    parcelas.reduce(
      (soma, parcela) =>
        soma +
        parcela.valor /
          (1 + taxaMensal) ** mesesEntre(dataAntecipacao, parseISO(parcela.vencimento)),
      0,
    ),
  )
  return { total, valorPresente, desconto: arredondar(total - valorPresente) }
}

export function formatarTaxa(taxa: number, unidade: 'a.m.' | 'a.a.') {
  const percentual = taxa.toLocaleString('pt-BR', {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${percentual} ${unidade}`
}

export function valorLiquidoAntecipacao(valor: number, iof: number) {
  return arredondar(Math.max(0, valor - iof))
}

export function calcularCredito({ valor, prazo, carencia, taxaMensal, data }: ParametrosCredito) {
  const mesesCarencia = carencia / 30
  const saldoInicial = arredondar(valor * (1 + taxaMensal) ** mesesCarencia)
  const parcela = arredondar(
    taxaMensal === 0
      ? saldoInicial / prazo
      : (saldoInicial * taxaMensal) / (1 - (1 + taxaMensal) ** -prazo),
  )
  let saldo = saldoInicial
  const parcelas = Array.from({ length: prazo }, (_, indice): ParcelaCredito => {
    const numero = indice + 1
    const juros = arredondar(saldo * taxaMensal)
    const amortizacao = numero === prazo ? saldo : arredondar(parcela - juros)
    saldo = arredondar(saldo - amortizacao)
    return {
      numero,
      vencimento: format(addMonths(data, numero + mesesCarencia), 'yyyy-MM-dd'),
      valor: arredondar(amortizacao + juros),
      juros,
      amortizacao,
      saldo,
    }
  })

  // Taxa fictícia fixa sobre o principal para a demonstração. O CET considera o IOF deduzido na liberação.
  const iof = arredondar(valor * 0.0038)
  const liquido = valorLiquidoAntecipacao(valor, iof)
  let menor = 0
  let maior = 1
  for (let tentativa = 0; tentativa < 48; tentativa += 1) {
    const taxa = (menor + maior) / 2
    const presente = parcelas.reduce(
      (soma, item) => soma + item.valor / (1 + taxa) ** (item.numero + mesesCarencia),
      0,
    )
    if (presente > liquido) menor = taxa
    else maior = taxa
  }

  return {
    parcela,
    total: arredondar(parcelas.reduce((soma, item) => soma + item.valor, 0)),
    taxaMensal,
    taxaAnual: (1 + taxaMensal) ** 12 - 1,
    cetAnual: (1 + (menor + maior) / 2) ** 12 - 1,
    iof,
    primeiroVencimento: format(addMonths(data, 1 + mesesCarencia), 'yyyy-MM-dd'),
    parcelas,
  }
}
