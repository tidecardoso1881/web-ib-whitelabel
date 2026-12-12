import { addDays, format, getDaysInMonth } from 'date-fns'
import {
  atualizarAgendamento as atualizarNaBase,
  cancelarAgendamento,
  readPix,
  type PixAgendamento,
  type PixDados,
  type PixRecorrencia,
} from '@/demo/pix'

/**
 * Regras do Pix agendado (H6.9): datas, próximos envios, total do período e as duas ações
 * que a base ainda não tem (editar e pular um envio da recorrência).
 */

export const RECORRENCIA_LABEL: Record<PixRecorrencia, string> = {
  unica: 'Única',
  semanal: 'Semanal',
  mensal: 'Mensal',
}

export const RECORRENCIA_PLURAL: Record<PixRecorrencia, string> = {
  unica: 'únicos',
  semanal: 'semanais',
  mensal: 'mensais',
}

/**
 * Agendamento como esta tela guarda: além dos campos da base, o dia do mês da recorrência
 * mensal (um Pix do dia 31 cai no dia 28 em fevereiro e volta ao 31 em março).
 */
export type Agendamento = PixAgendamento & { diaDoMes?: number }

const diaDoMes = (a: Agendamento) => a.diaDoMes ?? parseDia(a.data).getDate()

/** Dias que o total do período soma (os envios que vão sair a partir de hoje). */
export const PERIODO_DIAS = 30

/* ---------------- datas (aaaa-mm-dd, sempre no fuso de quem usa) ---------------- */

/** "2026-12-15" → Date à meia-noite local (sem o desvio de fuso do `new Date(texto)`). */
export function parseDia(dia: string): Date {
  const [y, m, d] = dia.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const toDia = (date: Date) => format(date, 'yyyy-MM-dd')

export const diaBR = (dia: string) => format(parseDia(dia), 'dd/MM/yyyy')

export function hoje(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

/** Primeira data que dá para agendar: amanhã. */
export const amanha = (now = new Date()) => addDays(hoje(now), 1)

/**
 * Data seguinte da recorrência; null para Pix único. No mensal, usa o dia do mês
 * original (`diaBase`), ajustado ao último dia dos meses curtos.
 */
export function proximaData(
  dia: string,
  recorrencia: PixRecorrencia,
  diaBase?: number,
): string | null {
  if (recorrencia === 'unica') return null
  const d = parseDia(dia)
  if (recorrencia === 'semanal') return toDia(addDays(d, 7))
  const mes = new Date(d.getFullYear(), d.getMonth() + 1, 1)
  mes.setDate(Math.min(diaBase ?? d.getDate(), getDaysInMonth(mes)))
  return toDia(mes)
}

/**
 * O agendamento com a próxima data a partir de hoje. Na demonstração nada "sai" de verdade:
 * uma recorrência cuja data já passou anda até o próximo envio; um Pix único passado fica
 * como está.
 */
export function emDia(a: Agendamento, now = new Date()): Agendamento {
  if (a.status !== 'ativo' || a.recorrencia === 'unica') return a
  const hojeDia = toDia(hoje(now))
  let data = a.data
  for (let i = 0; i < 1000 && data < hojeDia; i++) {
    const seguinte = proximaData(data, a.recorrencia, diaDoMes(a))
    if (!seguinte) break
    data = seguinte
  }
  return data === a.data ? a : { ...a, data, diaDoMes: diaDoMes(a) }
}

/**
 * Envios de um agendamento a partir da próxima data, respeitando a data final.
 * `ate` limita a lista (padrão: `n` envios).
 */
export function enviosDe(
  a: Agendamento,
  opts: { n?: number; de?: string; ate?: string } = {},
): string[] {
  const n = opts.n ?? 3
  const out: string[] = []
  let dia: string | null = a.data
  for (let i = 0; dia && i < 1000 && out.length < (opts.ate ? 400 : n); i++) {
    if (a.ate && dia > a.ate) break
    if (opts.ate && dia > opts.ate) break
    if (!opts.de || dia >= opts.de) out.push(dia)
    dia = proximaData(dia, a.recorrencia, diaDoMes(a))
  }
  return out
}

/** Ativos com a próxima data em dia, do mais próximo ao mais distante. */
export const ativos = (d: PixDados, now = new Date()) =>
  d.agendamentos
    .filter((a) => a.status === 'ativo')
    .map((a) => emDia(a, now))
    // Recorrência que já passou da data final terminou: não tem próximo envio.
    .filter((a) => !a.ate || a.data <= a.ate)
    .sort((a, b) => a.data.localeCompare(b.data))

export const cancelados = (d: PixDados) =>
  d.agendamentos
    .filter((a) => a.status === 'cancelado')
    .sort((a, b) => a.data.localeCompare(b.data))

/** Resumo do topo: quantos estão ativos, quantas recorrências e o total dos próximos 30 dias. */
export function resumoAgenda(d: PixDados, now = new Date()) {
  const lista = ativos(d, now)
  const de = toDia(hoje(now))
  const fim = toDia(addDays(hoje(now), PERIODO_DIAS - 1))
  let total = 0
  let envios = 0
  for (const a of lista) {
    const datas = enviosDe(a, { de, ate: fim })
    envios += datas.length
    total += datas.length * a.valor
  }
  return {
    ativos: lista.length,
    recorrencias: lista.filter((a) => a.recorrencia !== 'unica').length,
    envios,
    total: Math.round(total * 100) / 100,
  }
}

/* ---------------- ações ---------------- */

export type AgendamentoEdicao = Partial<
  Pick<
    Agendamento,
    'contatoNome' | 'chave' | 'valor' | 'data' | 'recorrencia' | 'ate' | 'descricao' | 'diaDoMes'
  >
>

/**
 * Muda um agendamento ativo (editar ou mover a data), pela ação da base. Campo enviado como
 * `undefined` é apagado (ex.: tirar a data final); data final e dia do mês só valem para
 * recorrência. Devolve o agendamento novo, ou null se ele não está mais ativo.
 */
export function atualizarAgendamento(
  accountId: string,
  id: string,
  patch: AgendamentoEdicao,
): Agendamento | null {
  const atual = readPix(accountId)?.agendamentos.find((a) => a.id === id) as Agendamento | undefined
  if (!atual) return null
  const recorrencia = patch.recorrencia ?? atual.recorrencia
  const changes: AgendamentoEdicao = { ...patch }
  if (recorrencia === 'unica') changes.ate = undefined
  if (recorrencia !== 'mensal') changes.diaDoMes = undefined
  if ('descricao' in changes && !changes.descricao) changes.descricao = undefined
  // diaDoMes é um campo só desta tela; a base guarda o objeto inteiro.
  return atualizarNaBase(accountId, id, changes as Parameters<typeof atualizarNaBase>[2])
}

/**
 * Cancela só o próximo envio: a recorrência pula para a data seguinte. Se não houver
 * próxima (Pix único ou passou da data final), o agendamento inteiro é cancelado.
 * Devolve `{ seguinte }` com a nova data (null quando cancelou tudo), ou null se não gravou.
 */
export function pularEnvio(accountId: string, id: string): { seguinte: string | null } | null {
  const salvo = readPix(accountId)?.agendamentos.find((x) => x.id === id && x.status === 'ativo')
  if (!salvo) return null
  const a = emDia(salvo)
  const seguinte = proximaData(a.data, a.recorrencia, diaDoMes(a))
  if (!seguinte || (a.ate && seguinte > a.ate)) {
    cancelarAgendamento(accountId, id)
    return { seguinte: null }
  }
  const ok = atualizarAgendamento(accountId, id, {
    data: seguinte,
    ...(a.recorrencia === 'mensal' ? { diaDoMes: diaDoMes(a) } : {}),
  })
  return ok ? { seguinte } : null
}

/* ---------------- dinheiro digitado ---------------- */

/** Máscara de valor: os dígitos entram pelos centavos ("123456" → "1.234,56"). */
export function maskValor(text: string): string {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11)
  if (!digits) return ''
  const cents = digits.padStart(3, '0')
  const int = cents.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${int},${cents.slice(-2)}`
}

export const parseValor = (text: string) => {
  const digits = text.replace(/\D/g, '')
  return digits ? Number(digits) / 100 : 0
}

export const valorParaCampo = (v: number) => maskValor(Math.round(v * 100).toString())
