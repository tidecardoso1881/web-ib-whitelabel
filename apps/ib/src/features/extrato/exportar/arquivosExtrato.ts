import { format, parseISO } from 'date-fns'
import { formatDate } from '@/components/data/dates'
import type { Lancamento } from '@/servicos'

export interface PeriodoExportacao {
  de: string
  ate: string
}

export interface DadosExportacao extends PeriodoExportacao {
  conta: string
  itens: Lancamento[]
  ocultarValores: boolean
}

export const cabecalhoExtrato = [
  'Data',
  'Hora',
  'Canal',
  'Descrição',
  'Contraparte',
  'Situação',
  'Valor (R$)',
]

const formatarValor = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
})

const situacao = {
  efetivado: 'Efetivado',
  futuro: 'Agendado',
  cancelado: 'Cancelado',
}

export function periodoDoExtrato({ de, ate }: PeriodoExportacao) {
  return `${formatDate(parseISO(de))} a ${formatDate(parseISO(ate))}`
}

export function nomeDoExtrato({ conta, de, ate }: DadosExportacao) {
  const contaArquivo = conta.replace(/[^\p{L}\p{N}_-]/gu, '-')
  return `extrato-${contaArquivo}-${de}-${ate}`
}

export function linhaDoExtrato(item: Lancamento, ocultarValores: boolean) {
  const data = parseISO(item.data)
  return {
    campos: [
      formatDate(data),
      item.data.includes('T') ? format(data, 'HH:mm') : '',
      item.canal,
      item.tipo,
      item.contraparte,
      situacao[item.status],
    ],
    valor: ocultarValores ? 'Oculto' : formatarValor.format(item.valor),
  }
}

function celulaDeTexto(texto: string) {
  // O apóstrofo impede a planilha de executar como fórmula o texto de uma contraparte.
  const formula = /^[\s\uFEFF]*[=+\-@]/u.test(texto) || /^[\t\r\n]/u.test(texto)
  const seguro = formula ? `'${texto}` : texto
  return /[;"\r\n]/u.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro
}

export function montarCsvExtrato(itens: Lancamento[], ocultarValores: boolean) {
  const linhas = itens.map((item) => {
    const { campos, valor } = linhaDoExtrato(item, ocultarValores)
    return [...campos.map(celulaDeTexto), valor].join(';')
  })
  return `\uFEFF${[cabecalhoExtrato.join(';'), ...linhas].join('\r\n')}\r\n`
}

export function baixarExtratoCsv(dados: DadosExportacao) {
  const arquivo = new Blob([montarCsvExtrato(dados.itens, dados.ocultarValores)], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = `${nomeDoExtrato(dados)}.csv`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
