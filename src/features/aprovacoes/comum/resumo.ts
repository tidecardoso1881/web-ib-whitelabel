import type { Pendencia, TipoPendencia } from '@/servicos/contratos/aprovacoes'

export const tiposTransferencias = ['TED', 'TEF', 'Boleto', 'Pix', 'Lote'] as const

export function resumirPendencias(pendencias: Pendencia[], tipo: TipoPendencia) {
  const itens = pendencias.filter((pendencia) => pendencia.tipo === tipo)
  return { quantidade: itens.length, valor: somarValores(itens) }
}

export function somarValores(pendencias: Pendencia[]) {
  return pendencias.reduce((centavos, item) => centavos + Math.round(item.valor * 100), 0) / 100
}
