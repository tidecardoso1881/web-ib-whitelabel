import { servicos } from '@/servicos'
import { useConsulta, useSession } from '@/servicos/react'
import type { CategoriaCompra, SituacaoCartao } from '@/servicos/contratos/cartoes'

/** Id da conta escolhida na sessão ('' sem conta). */
export function useContaId() {
  return useSession()?.accountId ?? ''
}

/** Resumo e lista de cartões da conta, já filtrados no serviço. */
export function useCartoes(filtro: { busca?: string; situacao?: SituacaoCartao } = {}) {
  const conta = useContaId()
  return useConsulta(
    conta ? ['cartoes', conta] : null,
    () => servicos.cartoes.listar({ conta, busca: filtro.busca, situacao: filtro.situacao }),
    [conta, filtro.busca, filtro.situacao],
  )
}

export function useCartao(id: string) {
  const conta = useContaId()
  return useConsulta(
    conta ? ['cartoes', conta] : null,
    () => servicos.cartoes.obter({ conta, id }),
    [conta, id],
  )
}

/** Compras do cartão no mês atual ou no anterior, mais recentes primeiro. */
export function useCompras(id: string, periodo: 'atual' | 'anterior', categoria?: CategoriaCompra) {
  const conta = useContaId()
  return useConsulta(
    conta ? ['cartoes', conta] : null,
    () => servicos.cartoes.compras({ conta, id, periodo, categoria }),
    [conta, id, periodo, categoria],
  )
}
