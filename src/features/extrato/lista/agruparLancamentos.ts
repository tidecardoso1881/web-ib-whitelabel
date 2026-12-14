import type { Lancamento } from '@/servicos'
import { diaExtrato } from '../filtros/filtrosExtrato'

export function agruparLancamentos(itens: Lancamento[]) {
  const futuros: Lancamento[] = []
  const porDia = new Map<string, Lancamento[]>()

  for (const item of itens) {
    if (item.status === 'futuro') {
      futuros.push(item)
    } else if (item.status === 'efetivado') {
      const dia = diaExtrato(item.data)
      const grupo = porDia.get(dia)
      if (grupo) grupo.push(item)
      else porDia.set(dia, [item])
    }
  }

  const dias = [...porDia].sort(([a], [b]) => b.localeCompare(a))
  return { dias, futuros }
}
