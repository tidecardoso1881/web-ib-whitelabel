import type { Lancamento } from '@ib/contratos/lancamentos'
import { dia } from '../formatar'
import { valorMonetario } from '../ui/valor'

export const abas = ['Últimos', 'Recebidos', 'Enviados', 'Agendados'] as const
export type Aba = (typeof abas)[number]
export type Periodo = 'Diário' | 'Mensal'
const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export function filtrar(itens: Lancamento[], aba: Aba, busca: string, canal: string) {
  const termo = normalizar(busca.trim())
  return itens.filter((i) => {
    if (canal && i.canal !== canal) return false
    if (aba === 'Agendados' && i.status !== 'futuro') return false
    if (aba === 'Recebidos' && (i.status !== 'efetivado' || i.valor <= 0)) return false
    if (aba === 'Enviados' && (i.status !== 'efetivado' || i.valor >= 0)) return false
    return normalizar([i.tipo, i.contraparte, i.id, dia(i.data), i.canal].join(' ')).includes(termo)
  })
}
export function dataHora(data: string) {
  return dia(data) + (data.includes('T') ? ' às ' + data.slice(11, 16) : '')
}
export function rotulo(i: Lancamento) {
  return (
    i.tipo +
    (i.status === 'futuro' ? ' · Agendado' : i.status === 'cancelado' ? ' · Cancelado' : '')
  )
}
export function agrupar(itens: Lancamento[], periodo: Periodo) {
  const grupos = new Map<string, Lancamento[]>()
  for (const i of itens) {
    const chave = i.data.slice(0, periodo === 'Diário' ? 10 : 7)
    const grupo = grupos.get(chave)
    if (grupo) grupo.push(i)
    else grupos.set(chave, [i])
  }
  return [...grupos].sort(([a], [b]) => b.localeCompare(a))
}
export function totais(itens: Lancamento[]) {
  let entradas = 0,
    saidas = 0
  for (const i of itens) {
    if (i.status !== 'efetivado') continue
    const centavos = Math.round(i.valor * 100)
    if (centavos > 0) entradas += centavos
    else saidas -= centavos
  }
  return { entradas: entradas / 100, saidas: saidas / 100 }
}
// Reconstitui os fechamentos antes de aplicar os filtros de exibição.
export function fechamentos(itens: Lancamento[], saldo: number, periodo: Periodo) {
  const resultado = new Map<string, number>()
  let centavos = Math.round(saldo * 100)
  for (const [chave, grupo] of agrupar(
    itens.filter((i) => i.status === 'efetivado'),
    periodo,
  )) {
    resultado.set(chave, centavos / 100)
    const { entradas, saidas } = totais(grupo)
    centavos += Math.round(saidas * 100) - Math.round(entradas * 100)
  }
  return resultado
}
export function periodoExtenso(chave: string) {
  const mensal = chave.length === 7
  return new Date((mensal ? chave + '-01' : chave) + 'T12:00:00').toLocaleDateString('pt-BR', {
    day: mensal ? undefined : 'numeric',
    month: 'long',
    year: 'numeric',
  })
}
export function relatorio(itens: Lancamento[], oculto: boolean) {
  return itens
    .map((i) =>
      [dataHora(i.data), i.id, rotulo(i), i.contraparte, valorMonetario(i.valor, oculto)].join(
        ' | ',
      ),
    )
    .join('\n')
}
export const bloqueado = 1250
export const tarifas = 35.5
