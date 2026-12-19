import type { ContaBancaria } from '@ib/contratos/contas'

/** Iniciais do avatar: primeira letra do primeiro e do último nome. */
export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : ''
  return (primeira + ultima).toLocaleUpperCase('pt-BR')
}

export function plural(quantidade: number, singular: string, mais: string) {
  return `${quantidade.toLocaleString('pt-BR')} ${quantidade === 1 ? singular : mais}`
}

export function dadosDaConta({ agencia, conta, categoria }: ContaBancaria) {
  return `AGÊNCIA ${agencia} | CONTA ${conta} | ${categoria.toLocaleUpperCase('pt-BR')}`
}

/** Fatia de entradas no total movimentado, entre 0 e 1. */
export function proporcao(entradas: number, saidas: number) {
  const total = entradas + saidas
  return total > 0 ? entradas / total : 0
}
