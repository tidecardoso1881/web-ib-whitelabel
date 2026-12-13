import { dataBoleto } from '@/features/cobranca/comum/regrasBoleto'
import type { BoletoDda } from '@/servicos/contratos/dda'
import { situacoesDda } from './dda'

const valorEmReais = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
})

function celulaCsv(texto: string) {
  const seguro = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/u.test(texto) ? `'${texto}` : texto
  return `"${seguro.replaceAll('"', '""')}"`
}

export function baixarTabelaDda(boletos: readonly BoletoDda[], ocultarValores: boolean) {
  const linhas = [
    ['Beneficiário', 'Vencimento', 'Situação', 'Valor (R$)'],
    ...boletos.map((boleto) => [
      boleto.beneficiario,
      dataBoleto(boleto.vencimento),
      situacoesDda.find(({ value }) => value === boleto.situacao)?.label ?? boleto.situacao,
      ocultarValores ? 'Oculto' : valorEmReais.format(boleto.valor),
    ]),
  ]
  const csv = linhas.map((linha) => linha.map(celulaCsv).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'boletos-dda.csv'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
