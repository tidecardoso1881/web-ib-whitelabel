import { formatBRL } from '@/components/data/Money'
import { rotuloDecisao, type RegistroHistorico } from './historico'

function celulaCsv(texto: string) {
  // Evita que a planilha interprete descrições ou motivos como fórmulas.
  const seguro = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/u.test(texto) ? `'${texto}` : texto
  return `"${seguro.replaceAll('"', '""')}"`
}

export function baixarHistorico(itens: RegistroHistorico[], ocultarValores: boolean) {
  const linhas = [
    ['Operação', 'Tipo', 'Valor', 'Decisão', 'Decidida por', 'Decidida em', 'Motivo'],
    ...itens.map((item) => [
      item.descricao,
      item.tipo,
      ocultarValores ? 'Oculto' : formatBRL(item.valor),
      rotuloDecisao[item.status],
      item.decididaPor ?? '',
      item.decididaEm ? new Date(item.decididaEm).toLocaleString('pt-BR') : '',
      item.motivo ?? '',
    ]),
  ]
  const csv = linhas.map((linha) => linha.map(celulaCsv).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'historico-de-aprovacoes.csv'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
