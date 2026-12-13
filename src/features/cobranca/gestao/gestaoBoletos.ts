import { dataBoleto } from '@/features/cobranca/comum/regrasBoleto'
import { rotulosStatus } from '@/features/cobranca/comum/rotulosStatus'
import { servicos } from '@/servicos'
import type {
  AcaoBoleto,
  Boleto,
  FiltroStatusBoleto,
  FiltrosBoletos,
} from '@/servicos/contratos/cobranca'

export const abas = [
  { value: 'todos', label: 'Todos' },
  { value: 'a-vencer', label: 'A vencer' },
  { value: 'vencido', label: 'Vencidos' },
  { value: 'pago', label: 'Pagos' },
  { value: 'protestado', label: 'Protestados' },
  { value: 'negativado', label: 'Negativados' },
  { value: 'negociado', label: 'Negociados' },
  { value: 'recorrencias', label: 'Recorrências' },
] satisfies { value: FiltroStatusBoleto | 'todos'; label: string }[]

export type AbaGestao = (typeof abas)[number]['value']

export const maximoAcaoEmLote = 120

export type TipoAcaoGestao = Extract<
  AcaoBoleto,
  {
    tipo: 'cancelar' | 'prorrogar' | 'enviar-email' | 'exportar' | 'simular-pagamento'
  }
>['tipo']

export const acoesGestao: Record<TipoAcaoGestao, string> = {
  cancelar: 'Baixar/cancelar',
  prorrogar: 'Prorrogar vencimento',
  'enviar-email': 'Enviar 2ª via por e-mail',
  exportar: 'Exportar CSV',
  'simular-pagamento': 'Simular pagamento',
}

const conclusoes: Record<TipoAcaoGestao, { singular: string; plural: string }> = {
  cancelar: { singular: 'boleto cancelado', plural: 'boletos cancelados' },
  prorrogar: { singular: 'boleto prorrogado', plural: 'boletos prorrogados' },
  'enviar-email': {
    singular: 'boleto enviado por e-mail (simulação)',
    plural: 'boletos enviados por e-mail (simulação)',
  },
  exportar: { singular: 'boleto exportado', plural: 'boletos exportados' },
  'simular-pagamento': {
    singular: 'boleto liquidado na simulação',
    plural: 'boletos liquidados na simulação',
  },
}

export function resultadoGestao(tipo: TipoAcaoGestao, quantidade: number) {
  const { singular, plural } = conclusoes[tipo]
  return `${quantidade} ${quantidade === 1 ? singular : plural}`
}

export const boletoAberto = ({ status }: Boleto) => status !== 'pago' && status !== 'cancelado'
export const boletoId = (boleto: Boleto) => boleto.id
export const rotuloBoleto = (boleto: Boleto) =>
  `boleto ${boleto.nossoNumero} de ${boleto.pagador.nome}`

export async function consultarGestao(filtros: FiltrosBoletos) {
  const tamanho = 100
  const primeira = await servicos.cobranca.listarBoletos({ ...filtros, pagina: 1, tamanho })
  const restantes = Math.ceil(primeira.total / tamanho) - 1
  if (restantes <= 0) return primeira

  // O DataTable ordena a carteira filtrada inteira, incluindo as páginas seguintes.
  const outras = await Promise.all(
    Array.from({ length: restantes }, (_, indice) =>
      servicos.cobranca.listarBoletos({ ...filtros, pagina: indice + 2, tamanho }),
    ),
  )
  return { ...primeira, itens: [...primeira.itens, ...outras.flatMap((pagina) => pagina.itens)] }
}

function celulaCsv(texto: string) {
  const seguro =
    /^[\s\uFEFF]*[=+\-@]/u.test(texto) || /^[\t\r\n]/u.test(texto) ? `'${texto}` : texto
  return `"${seguro.replaceAll('"', '""')}"`
}

const formatarValor = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
})

export function baixarCsvBoletos(boletos: Boleto[], ocultar: boolean) {
  const cabecalho = 'Nosso número;Pagador;Cedente;Vencimento;Valor (R$);Status'
  const linhas = boletos.map((boleto) =>
    [
      boleto.nossoNumero,
      boleto.pagador.nome,
      boleto.cedente.nome,
      dataBoleto(boleto.vencimento),
      ocultar ? 'Oculto' : formatarValor.format(boleto.valor),
      rotulosStatus[boleto.status],
    ]
      .map(celulaCsv)
      .join(';'),
  )
  const arquivo = new Blob(['\uFEFF', [cabecalho, ...linhas].join('\r\n'), '\r\n'], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = 'boletos.csv'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
