import type { LimitePessoa } from '@/servicos/contratos/limites'

export interface UsoPeriodo {
  total: number
  usado: number
  disponivel: number
  /** Percentual usado, de 0 a 100. */
  percentual: number
}

const arredondar = (valor: number) => Math.round(valor * 100) / 100

/** Usado = total − disponível. */
export function usoDiurno(limite: LimitePessoa): UsoPeriodo {
  const usado = arredondar(Math.max(0, limite.total - limite.disponivel))
  return {
    total: limite.total,
    usado,
    disponivel: limite.disponivel,
    percentual: percentualUsado(usado, limite.total),
  }
}

/**
 * O serviço só tem o limite diurno. Na demonstração, o limite noturno é 20% do total diurno
 * do tipo (2 casas) e ninguém usou ainda, então o usado noturno é 0.
 */
export const FATOR_NOTURNO = 0.2

export function usoNoturno(limite: LimitePessoa): UsoPeriodo {
  const total = arredondar(limite.total * FATOR_NOTURNO)
  return { total, usado: 0, disponivel: total, percentual: 0 }
}

export function percentualUsado(usado: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(100, Math.round((usado / total) * 100))
}
