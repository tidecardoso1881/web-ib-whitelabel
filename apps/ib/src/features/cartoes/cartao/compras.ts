import type { Compra } from '@/servicos/contratos/cartoes'

export interface DiaDeCompras {
  /** aaaa-mm-dd */
  dia: string
  compras: Compra[]
  total: number
}

/** Agrupa por dia, mantendo a ordem de entrada (mais recentes primeiro). */
export function agruparPorDia(compras: Compra[]): DiaDeCompras[] {
  const grupos: DiaDeCompras[] = []
  for (const c of compras) {
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.dia === c.data) {
      ultimo.compras.push(c)
      ultimo.total += c.valor
    } else {
      grupos.push({ dia: c.data, compras: [c], total: c.valor })
    }
  }
  return grupos
}

/** "À vista" ou "Parcela 2 de 3". */
export function textoDaParcela(parcela: Compra['parcela']) {
  return parcela.total > 1 ? `Parcela ${parcela.atual} de ${parcela.total}` : 'À vista'
}
