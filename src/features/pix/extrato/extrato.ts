import { format } from 'date-fns'
import type { Period } from '@/components/data/dates'
import { valorDisponivelDevolucao, type PixDados } from '@/demo/pix'
import { ativos, enviosDe } from '../agendado/agenda'
import { CHAVE_LABEL } from '../lib/chave'

/**
 * Regras do Extrato Pix (H6.7): junta os Pix realizados e os agendamentos ativos numa lista
 * só, filtra por aba, período e busca, e agrupa por dia (do mais recente ao mais antigo).
 */

export type PixAba = 'todos' | 'recebidos' | 'enviados' | 'agendados'

export type PixLinhaTipo = 'recebido' | 'enviado' | 'devolvido' | 'agendado'

export interface PixLinha {
  id: string
  tipo: PixLinhaTipo
  /** Dia da linha, aaaa-mm-dd (no fuso de quem usa). */
  dia: string
  nome: string
  descricao?: string
  /** Com sinal: entrada positiva, saída negativa. */
  valor: number
  recorrente: boolean
  /** Pix já realizado: abre o comprovante. */
  realizado: boolean
  /** Parte do valor recebido que ainda pode ser devolvida (só Pix recebido). */
  devolvivel: number
  /** Texto para a busca (nome, chave, descrição e identificador, em minúsculas e sem acento). */
  busca: string
}

/** Quantos envios futuros de cada agendamento aparecem (o primeiro e os dois seguintes). */
const ENVIOS_POR_AGENDAMENTO = 3

export const TIPO_LABEL: Record<PixLinhaTipo, string> = {
  recebido: 'Pix recebido',
  enviado: 'Pix enviado',
  devolvido: 'Pix devolvido',
  agendado: 'Pix agendado',
}

export const ABAS: { value: PixAba; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'recebidos', label: 'Recebidos' },
  { value: 'enviados', label: 'Enviados' },
  { value: 'agendados', label: 'Agendados' },
]

const semAcento = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export const dia = (iso: string) => format(new Date(iso), 'yyyy-MM-dd')

/** Linhas do extrato: Pix realizados e agendamentos ativos (cancelados saem). */
export function linhasDoExtrato(accountId: string, dados: PixDados): PixLinha[] {
  const chaveDe = new Map(
    dados.contatos.map((c) => [
      c.nome,
      c.chave ? `${CHAVE_LABEL[c.chave.tipo]} ${c.chave.valor}` : '',
    ]),
  )
  const realizadas = dados.transacoes.map<PixLinha>((t) => {
    const tipo: PixLinhaTipo =
      t.tipo === 'devolucao' ? 'devolvido' : t.direcao === 'recebido' ? 'recebido' : 'enviado'
    return {
      id: t.id,
      tipo,
      dia: dia(t.data),
      nome: t.contraparte,
      descricao: t.descricao,
      valor: t.direcao === 'recebido' ? t.valor : -t.valor,
      recorrente: false,
      realizado: true,
      devolvivel: tipo === 'recebido' ? valorDisponivelDevolucao(accountId, t.id) : 0,
      busca: semAcento(
        [t.contraparte, chaveDe.get(t.contraparte), t.descricao, t.endToEndId]
          .filter(Boolean)
          .join(' '),
      ),
    }
  })
  // Cada envio futuro é uma linha: a recorrência anda até o próximo envio (`ativos`) e lista os
  // próximos, sem passar da data final (`enviosDe`).
  const agendadas = ativos(dados).flatMap((a) =>
    enviosDe(a, { n: ENVIOS_POR_AGENDAMENTO }).map<PixLinha>((diaDoEnvio) => ({
      id: `${a.id}:${diaDoEnvio}`,
      tipo: 'agendado',
      dia: diaDoEnvio,
      nome: a.contatoNome,
      descricao: a.descricao,
      valor: -a.valor,
      recorrente: a.recorrencia !== 'unica',
      realizado: false,
      devolvivel: 0,
      busca: semAcento(
        [a.contatoNome, a.chave && `${CHAVE_LABEL[a.chave.tipo]} ${a.chave.valor}`, a.descricao]
          .filter(Boolean)
          .join(' '),
      ),
    })),
  )
  return [...realizadas, ...agendadas]
}

const NAS_ABAS: Record<PixAba, (l: PixLinha) => boolean> = {
  todos: () => true,
  recebidos: (l) => l.tipo === 'recebido',
  enviados: (l) => l.tipo === 'enviado' || l.tipo === 'devolvido',
  agendados: (l) => l.tipo === 'agendado',
}

export const naAba = (linhas: PixLinha[], aba: PixAba) => linhas.filter(NAS_ABAS[aba])

export interface FiltroPix {
  periodo: Period
  busca: string
}

/** Período inclui o dia inteiro do início e do fim. */
function noPeriodo(linha: PixLinha, { from, to }: Period) {
  if (from && linha.dia < format(from, 'yyyy-MM-dd')) return false
  if (to && linha.dia > format(to, 'yyyy-MM-dd')) return false
  return true
}

export function filtrar(linhas: PixLinha[], { periodo, busca }: FiltroPix): PixLinha[] {
  const termo = semAcento(busca.trim())
  // Agendados são futuros: o período (que termina hoje) não se aplica a eles.
  return linhas.filter(
    (l) => (l.tipo === 'agendado' || noPeriodo(l, periodo)) && (!termo || l.busca.includes(termo)),
  )
}

export interface GrupoDoDia {
  dia: string
  linhas: PixLinha[]
  /** Entradas menos saídas do dia. */
  total: number
}

/** Do dia mais recente ao mais antigo; dentro do dia, a ordem em que chegaram. */
export function agruparPorDia(linhas: PixLinha[]): GrupoDoDia[] {
  const porDia = new Map<string, PixLinha[]>()
  for (const l of linhas) porDia.set(l.dia, [...(porDia.get(l.dia) ?? []), l])
  return [...porDia.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([d, ls]) => ({
      dia: d,
      linhas: ls,
      total: Math.round(ls.reduce((s, l) => s + Math.round(l.valor * 100), 0)) / 100,
    }))
}
