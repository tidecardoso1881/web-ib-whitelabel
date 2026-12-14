import { servicos, type Lancamento } from '@/servicos'
import type { FiltrosLancamentos } from '@/servicos/contratos/lancamentos'
import { diaExtrato } from './filtrosExtrato'

export const TAMANHO_PAGINA_EXTRATO = 50

/** Lê as páginas necessárias sem depender de detalhes do transporte. */
export async function consultarPaginasExtrato(filtros: FiltrosLancamentos, limite = Infinity) {
  const primeira = await servicos.lancamentos.listar({
    ...filtros,
    pagina: 1,
    tamanho: TAMANHO_PAGINA_EXTRATO,
  })
  const itens = [...primeira.itens]
  const ultimaPagina = Math.min(limite, Math.ceil(primeira.total / primeira.tamanho))
  for (let pagina = 2; pagina <= ultimaPagina; pagina++) {
    const resultado = await servicos.lancamentos.listar({
      ...filtros,
      pagina,
      tamanho: primeira.tamanho,
    })
    itens.push(...resultado.itens)
  }
  return { itens, total: primeira.total }
}

/** O saldo real do dia inclui as movimentações que os filtros da lista escondem. */
export function saldosDoExtrato(saldo: number, efetivados: Lancamento[]) {
  const movimentoPorDia = new Map<string, number>()
  for (const item of efetivados) {
    const dia = diaExtrato(item.data)
    movimentoPorDia.set(dia, (movimentoPorDia.get(dia) ?? 0) + Math.round(item.valor * 100))
  }
  const saldos = new Map<string, number>()
  let centavos = Math.round(saldo * 100)
  for (const dia of [...movimentoPorDia.keys()].sort().reverse()) {
    saldos.set(dia, centavos / 100)
    centavos -= movimentoPorDia.get(dia) ?? 0
  }
  return saldos
}
