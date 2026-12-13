import { endOfDay, startOfDay } from 'date-fns'
import type { Pendencia } from '@/servicos/contratos/aprovacoes'

type Decisao = Exclude<Pendencia['status'], 'pendente'>

export type RegistroHistorico = Pendencia & { status: Decisao }

export interface FiltrosHistorico {
  decisao: Decisao | 'todas'
  inicio?: Date
  fim?: Date
}

export const filtrosIniciais: FiltrosHistorico = { decisao: 'todas' }

export const rotuloDecisao: Record<Decisao, string> = {
  aprovada: 'Aprovada',
  reprovada: 'Reprovada',
}

const instante = (item: Pendencia) =>
  item.decididaEm ? Date.parse(item.decididaEm) : Number.MIN_SAFE_INTEGER

export function filtrarHistorico(
  itens: readonly Pendencia[],
  { decisao, inicio, fim }: FiltrosHistorico,
): RegistroHistorico[] {
  const de = inicio ? startOfDay(inicio).getTime() : -Infinity
  const ate = fim ? endOfDay(fim).getTime() : Infinity

  return itens
    .filter((item): item is RegistroHistorico => {
      if (item.status === 'pendente' || (decisao !== 'todas' && item.status !== decisao)) {
        return false
      }
      if (!item.decididaEm) return !inicio && !fim
      const data = instante(item)
      return data >= de && data <= ate
    })
    .sort((a, b) => instante(b) - instante(a))
}
