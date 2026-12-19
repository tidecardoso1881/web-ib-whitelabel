import type { ContaBancaria } from '@ib/contratos/contas'
import { criarStore } from './store'

export type FaixaDeSaldo = 'qualquer' | 'positivo' | 'zerado'
export interface FiltroContas {
  busca: string
  categoria: string
  cedente: string
  saldo: FaixaDeSaldo
}
export const filtroVazio: FiltroContas = {
  busca: '',
  categoria: '',
  cedente: '',
  saldo: 'qualquer',
}
export const faixasDeSaldo: { valor: FaixaDeSaldo; rotulo: string }[] = [
  { valor: 'qualquer', rotulo: 'Qualquer saldo' },
  { valor: 'positivo', rotulo: 'Saldo positivo' },
  { valor: 'zerado', rotulo: 'Saldo zerado ou negativo' },
]

const simples = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

export function filtrarContas(contas: ContaBancaria[], filtro: FiltroContas) {
  const busca = simples(filtro.busca)
  return contas.filter(({ conta, razaoSocial, categoria, saldo }) => {
    if (busca && !simples([conta, razaoSocial, categoria].join(' ')).includes(busca)) return false
    if (filtro.categoria && categoria !== filtro.categoria) return false
    if (filtro.cedente && razaoSocial !== filtro.cedente) return false
    if (filtro.saldo === 'positivo') return saldo > 0
    if (filtro.saldo === 'zerado') return saldo <= 0
    return true
  })
}

/** Quantos campos da tela Filtrar estão preenchidos (a busca fica de fora, ela tem campo próprio). */
export function filtrosAtivos({ categoria, cedente, saldo }: FiltroContas) {
  return [categoria, cedente, saldo !== 'qualquer'].filter(Boolean).length
}

export function opcoesDoFiltro(contas: ContaBancaria[]) {
  const unicos = (valores: string[]) =>
    [...new Set(valores)].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  return {
    categorias: unicos(contas.map((conta) => conta.categoria)),
    cedentes: unicos(contas.map((conta) => conta.razaoSocial)),
  }
}

export const filtroDeContas = criarStore<FiltroContas>(filtroVazio)
export const mudarFiltro = (parte: Partial<FiltroContas>) =>
  filtroDeContas.definir((anterior) => ({ ...anterior, ...parte }))
export const limparFiltro = () => filtroDeContas.definir(filtroVazio)
