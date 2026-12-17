import type { Lancamento } from '@ib/contratos/lancamentos'
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export function reais(valor: number) {
  return moeda.format(valor)
}
export function dia(data: string) {
  return data.slice(0, 10).split('-').reverse().join('/')
}
export function porDia(itens: Lancamento[]) {
  const grupos = new Map<string, Lancamento[]>()
  for (const item of itens) {
    const chave = dia(item.data)
    const grupo = grupos.get(chave)
    if (grupo) grupo.push(item)
    else grupos.set(chave, [item])
  }
  return Array.from(grupos, ([title, data]) => ({ title, data }))
}
