import { parseISO } from 'date-fns'
import type { Lancamento } from '@/servicos'
import { diaExtrato } from '../filtros/filtrosExtrato'

export type UnidadeConsolidado = 'dia' | 'mes'

export interface LinhaConsolidado {
  periodo: string
  entradas: number
  saidas: number
  saldo: number | undefined
}

interface RecorteConsolidado {
  de: string
  ate: string
  unidade: UnidadeConsolidado
}

export function consolidarExtrato(
  itens: Lancamento[],
  saldosPorDia: ReadonlyMap<string, number>,
  { de, ate, unidade }: RecorteConsolidado,
): LinhaConsolidado[] {
  const porPeriodo = new Map<string, { entradas: number; saidas: number }>()
  const chave = (dia: string) => (unidade === 'dia' ? dia : dia.slice(0, 7))

  for (const item of itens) {
    if (item.status !== 'efetivado') continue
    const dia = diaExtrato(item.data)
    if (dia < de || dia > ate) continue

    const periodo = chave(dia)
    const valor = Math.round(item.valor * 100)
    const totais = porPeriodo.get(periodo) ?? { entradas: 0, saidas: 0 }
    totais.entradas += Math.max(0, valor)
    totais.saidas += Math.max(0, -valor)
    porPeriodo.set(periodo, totais)
  }

  // O saldo do mês é o do último dia movimentado até o fim do recorte, mesmo com filtros.
  const saldoPorPeriodo = new Map<string, number>()
  for (const [dia, saldo] of [...saldosPorDia].sort(([a], [b]) => a.localeCompare(b))) {
    if (dia >= de && dia <= ate) saldoPorPeriodo.set(chave(dia), saldo)
  }

  return [...porPeriodo]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([periodo, { entradas, saidas }]) => ({
      periodo,
      entradas: entradas / 100,
      saidas: saidas / 100,
      saldo: saldoPorPeriodo.get(periodo),
    }))
}

export function dataConsolidado(periodo: string) {
  return parseISO(periodo.length === 7 ? `${periodo}-01` : periodo)
}
