import { format, parseISO } from 'date-fns'
import { formatBRL } from '@/components/data/Money'
import type { Lancamento } from '@/servicos'

export function dadosComprovante(conta: string, lancamento: Lancamento) {
  const valor = Math.abs(lancamento.valor)
  const direcao = lancamento.valor < 0 ? 'Para' : 'De'
  const data = parseISO(lancamento.data)
  const dataFormatada = format(data, 'dd/MM/yyyy')
  const status = {
    efetivado: 'Concluída',
    futuro: 'Agendado',
    cancelado: 'Cancelada',
  }[lancamento.status]
  const linhas = [
    { label: 'Descrição', value: lancamento.tipo },
    { label: 'Canal', value: lancamento.canal },
    { label: 'Data', value: dataFormatada },
    { label: direcao, value: lancamento.contraparte },
  ]
  if (lancamento.data.length > 10) linhas.push({ label: 'Horário', value: format(data, 'HH:mm') })

  // O código identifica apenas este comprovante de demonstração.
  const codigo = [...`${conta}\0${lancamento.id}`]
    .reduce((hash, caractere) => (Math.imul(hash, 33) + caractere.charCodeAt(0)) >>> 0, 5381)
    .toString(16)
    .toUpperCase()
    .padStart(8, '0')

  return {
    authCode: `E${codigo}`,
    status,
    linhas,
    valor,
    valorLabel: lancamento.valor < 0 ? 'Valor enviado' : 'Valor recebido',
    dataFormatada,
  }
}

export function resumoComprovante(conta: string, lancamento: Lancamento, ocultarValor: boolean) {
  const { status, dataFormatada, valor, valorLabel } = dadosComprovante(conta, lancamento)
  const linhas = [
    `Comprovante de demonstração · ${lancamento.canal}`,
    `Data: ${dataFormatada}`,
    `Situação: ${status}`,
  ]
  if (!ocultarValor) linhas.push(`${valorLabel}: ${formatBRL(valor)}`)
  return linhas.join('\n')
}
