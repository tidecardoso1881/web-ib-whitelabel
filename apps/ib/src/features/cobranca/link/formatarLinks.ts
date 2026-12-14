import { formatBRL } from '@/components/data/Money'
import { dataBoleto } from '@/features/cobranca/comum/regrasBoleto'
import type { LinkPagamento, MeioPagamentoLink } from '@/servicos/contratos/linksPagamento'

export const rotulosMeios: Record<MeioPagamentoLink, string> = {
  boleto: 'Boleto',
  pix: 'Pix',
  cartao: 'Cartão',
}

export const rotulosSituacao: Record<LinkPagamento['situacao'], string> = {
  ativo: 'Ativo',
  pago: 'Pago',
  expirado: 'Expirado',
  desativado: 'Desativado',
}

const diaBancario = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' })

export const hojeEmSaoPaulo = () => diaBancario.format(new Date())

function celulaCsv(texto: string) {
  const seguro =
    /^[\s\uFEFF]*[=+\-@]/u.test(texto) || /^[\t\r\n]/u.test(texto) ? `'${texto}` : texto
  return `"${seguro.replaceAll('"', '""')}"`
}

export function baixarLinks(links: LinkPagamento[], ocultar: boolean) {
  const linhas = [
    ['Descrição', 'Valor', 'Validade', 'Situação', 'Meios de pagamento', 'Link'],
    ...links.map(({ descricao, valor, validade, situacao, meios, url }) => [
      descricao,
      valor === undefined ? 'Valor aberto' : ocultar ? 'Oculto' : formatBRL(valor),
      dataBoleto(validade),
      rotulosSituacao[situacao],
      meios.map((meio) => rotulosMeios[meio]).join(', '),
      url,
    ]),
  ]
  const csv = linhas.map((linha) => linha.map(celulaCsv).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'links-de-pagamento.csv'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
