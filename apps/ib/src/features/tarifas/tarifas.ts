import { format, startOfMonth } from 'date-fns'
import { servicos } from '@/servicos'
import type { Lancamento } from '@/servicos/contratos/lancamentos'
import type { TarifaAvulsa } from '@/servicos/contratos/tarifas'

const diaIso = (data: Date) => format(data, 'yyyy-MM-dd')

/** Sem acento, sem maiúsculas e sem espaços nas pontas. */
export function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()
}

export function correspondeBusca(tarifa: TarifaAvulsa, busca: string) {
  return normalizar(tarifa.servico).includes(normalizar(busca))
}

/** "Não tem" quando sempre é cobrado; "N por mês" nos demais. */
export function textoGratuitas(gratuitas: number) {
  return gratuitas === 0 ? 'Não tem' : `${gratuitas} por mês`
}

const TAMANHO_DA_PAGINA = 100

/** Débitos de tarifa efetivados do dia 1 do mês até hoje, com a soma dos valores. */
export async function consultarCobradasNoMes(conta: string, hoje = new Date()) {
  const todos: Lancamento[] = []
  // Lê todas as páginas antes de filtrar e somar: uma só página deixaria tarifas de fora.
  for (let numero = 1; ; numero++) {
    const pagina = await servicos.lancamentos.listar({
      conta,
      canal: 'Tarifa',
      de: diaIso(startOfMonth(hoje)),
      ate: diaIso(hoje),
      pagina: numero,
      tamanho: TAMANHO_DA_PAGINA,
    })
    todos.push(...pagina.itens)
    if (pagina.itens.length === 0 || todos.length >= pagina.total) break
  }
  const itens = todos.filter((l) => l.status === 'efetivado' && l.valor < 0)
  const total = itens.reduce((soma, l) => soma + Math.abs(l.valor), 0)
  return { itens, total }
}

/** "12/12/2026" a partir de "2026-12-12" ou de uma data com hora. */
export function dataCurta(data: string) {
  const [y, m, d] = data.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}
