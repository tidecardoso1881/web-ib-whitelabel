import { endOfWeek, format, startOfWeek } from 'date-fns'
import { formatDate } from '@/components/data/dates'
import { formatBRL } from '@/components/data/Money'
import { servicos, type Lancamento } from '@/servicos'
import type { Pendencia } from '@/servicos/contratos/aprovacoes'

const canais = ['TED', 'TEF', 'Boleto', 'Convênio'] as const
const historico = [
  { status: 'efetivado', situacao: 'realizada', total: 'enviado' },
  { status: 'futuro', situacao: 'agendada', total: 'agendado' },
] as const

export const situacoes = {
  realizada: { label: 'Realizada', tone: 'sucesso' },
  agendada: { label: 'Agendada', tone: 'info' },
  pendente: { label: 'Aguardando aprovação', tone: 'atencao' },
} as const

type Situacao = keyof typeof situacoes

export interface OperacaoPainel {
  id: string
  data: string
  canal: Lancamento['canal']
  tipo: string
  contraparte: string
  valor: number
  situacao: Situacao
}

export function dataDaOperacao(data: string) {
  return new Date(data.length === 10 ? `${data}T00:00:00` : data)
}

export function semanaDoPainel(agora: Date) {
  return {
    de: format(startOfWeek(agora, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
    ate: format(endOfWeek(agora, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
  }
}

export async function consultarLancamentos(
  conta: string,
  semana: ReturnType<typeof semanaDoPainel>,
) {
  const grupos = await Promise.all(
    historico.map(async ({ status, situacao, total }) => {
      const porCanal = await Promise.all(
        canais.map(async (canal) => {
          const [pagina, movimentoDaSemana] = await Promise.all([
            servicos.lancamentos.listar({ conta, canal, status, tamanho: 10 }),
            servicos.lancamentos.listar({ conta, canal, status, ...semana, tamanho: 1 }),
          ])
          return {
            operacoes: pagina.itens.map((item) => ({ ...item, situacao })),
            centavos: Math.round(movimentoDaSemana.saidas * 100),
          }
        }),
      )
      return {
        total,
        operacoes: porCanal.flatMap((canal) => canal.operacoes),
        valor: porCanal.reduce((soma, canal) => soma + canal.centavos, 0) / 100,
      }
    }),
  )

  return {
    operacoes: grupos.flatMap((grupo) => grupo.operacoes),
    enviado: grupos.find((grupo) => grupo.total === 'enviado')?.valor ?? 0,
    agendado: grupos.find((grupo) => grupo.total === 'agendado')?.valor ?? 0,
  }
}

export async function consultarPendencias(conta: string) {
  const consultarPagina = (pagina: number) =>
    servicos.aprovacoes.listar({ conta, status: 'pendente', pagina, tamanho: 100 })
  const primeira = await consultarPagina(1)
  const paginas = Math.ceil(primeira.total / primeira.tamanho)
  const demais = await Promise.all(
    Array.from({ length: Math.max(0, paginas - 1) }, (_, indice) => consultarPagina(indice + 2)),
  )
  return [primeira, ...demais].flatMap((pagina) => pagina.itens)
}

export function operacoesPendentes(
  pendencias: Pendencia[],
  semana: ReturnType<typeof semanaDoPainel>,
) {
  const operacoes = pendencias.flatMap<OperacaoPainel>((pendencia) => {
    const { id, criadaEm, descricao, lancamento, valor } = pendencia
    if (!canais.some((canal) => canal === lancamento.canal)) return []
    return [
      {
        id: `pendente-${id}`,
        data: criadaEm,
        tipo: descricao,
        canal: lancamento.canal,
        contraparte: lancamento.contraparte,
        valor: -valor,
        situacao: 'pendente',
      },
    ]
  })
  const centavos = operacoes.reduce((soma, operacao) => {
    const dia = format(dataDaOperacao(operacao.data), 'yyyy-MM-dd')
    return dia >= semana.de && dia <= semana.ate ? soma + Math.round(-operacao.valor * 100) : soma
  }, 0)
  return { operacoes, valor: centavos / 100 }
}

export function ultimasOperacoes(
  operacoes: OperacaoPainel[],
  filtro: Situacao | 'todas',
): OperacaoPainel[] {
  return operacoes
    .filter((operacao) => filtro === 'todas' || operacao.situacao === filtro)
    .sort((a, b) => dataDaOperacao(b.data).getTime() - dataDaOperacao(a.data).getTime())
}

function textoCsv(texto: string) {
  const seguro = /^[\s]*[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto
  return `"${seguro.replaceAll('"', '""')}"`
}

export function csvDasOperacoes(operacoes: OperacaoPainel[], ocultarValores: boolean) {
  const linhas = operacoes.map((operacao) => [
    formatDate(dataDaOperacao(operacao.data)),
    operacao.canal,
    operacao.tipo,
    operacao.contraparte,
    situacoes[operacao.situacao].label,
    ocultarValores ? 'Valor oculto' : formatBRL(operacao.valor),
  ])
  return [['Data', 'Canal', 'Operação', 'Contraparte', 'Situação', 'Valor'], ...linhas]
    .map((linha) => linha.map(textoCsv).join(';'))
    .join('\r\n')
}
