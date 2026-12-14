import { parseISO } from 'date-fns'
import { formatDate } from '@/components/data/dates'
import type { LinhaLote, Lote, RetornoLinhaLote } from '@/servicos/contratos/lotes'
import type { LinhaPlanilha } from '../importar/planilha'

export const rotuloSituacaoLote: Record<Lote['situacao'], string> = {
  'aguardando-aprovacao': 'Aguardando aprovação',
  processado: 'Processado',
  reprovado: 'Reprovado',
}

const rotuloSituacaoLinha: Record<RetornoLinhaLote['situacao'], string> = {
  'aguardando-aprovacao': 'Aguardando aprovação',
  efetivado: 'Efetivado',
  agendado: 'Agendado',
  reprovado: 'Reprovado',
}

export function pagamentosValidos(linhas: LinhaPlanilha[]): LinhaLote[] {
  return linhas.flatMap(({ pagamento }) => (pagamento ? [pagamento] : []))
}

export function somarPagamentos(pagamentos: LinhaLote[]) {
  return pagamentos.reduce((centavos, { valor }) => centavos + Math.round(valor * 100), 0) / 100
}

export function dataDaLinha(data: string) {
  return formatDate(parseISO(data))
}

function celulaCsv(valor: string) {
  const seguro = /^\s*[=+@-]/.test(valor) ? `'${valor}` : valor
  return `"${seguro.replaceAll('"', '""')}"`
}

export function csvDoLote(lote: Lote, ocultar: boolean) {
  const linhas = lote.linhas.map((linha) => [
    String(linha.numero),
    linha.nome,
    linha.tipo,
    dataDaLinha(linha.data),
    ocultar ? 'Valor oculto' : linha.valor.toFixed(2).replace('.', ','),
    rotuloSituacaoLinha[linha.situacao],
    linha.situacao === 'reprovado' ? (lote.motivoReprovacao ?? '') : '',
  ])
  return [['Linha', 'Nome', 'Tipo', 'Data', 'Valor', 'Situação', 'Motivo'], ...linhas]
    .map((linha) => linha.map(celulaCsv).join(';'))
    .join('\r\n')
}

export function baixarRetorno(lote: Lote, ocultar: boolean) {
  const arquivo = new Blob(['\uFEFF', csvDoLote(lote, ocultar)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = `retorno-${lote.id}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
