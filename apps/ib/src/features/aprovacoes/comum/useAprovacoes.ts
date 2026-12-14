import { servicos } from '@/servicos'
import type { Pendencia, TipoPendencia } from '@/servicos/contratos/aprovacoes'
import { useConsulta } from '@/servicos/react'

type Filtros = { status?: Pendencia['status']; tipo?: TipoPendencia }

export function useAprovacoes(conta: string, { status, tipo }: Filtros = {}) {
  return useConsulta(
    conta ? ['aprovacoes', conta] : null,
    async () => {
      const tamanho = 100
      const filtros = { conta, status, tipo, tamanho }
      const primeira = await servicos.aprovacoes.listar(filtros)
      const restantes = await Promise.all(
        Array.from({ length: Math.max(0, Math.ceil(primeira.total / tamanho) - 1) }, (_, indice) =>
          servicos.aprovacoes.listar({ ...filtros, pagina: indice + 2 }),
        ),
      )
      return primeira.itens.concat(restantes.flatMap((pagina) => pagina.itens))
    },
    [conta, status, tipo],
  )
}
