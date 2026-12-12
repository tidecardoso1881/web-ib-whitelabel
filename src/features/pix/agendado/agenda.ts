import { addDays, addMonths, format } from 'date-fns'
import {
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

/** Data seguinte da recorrência; null para Pix único. */
export function proximaData(dia: string, recorrencia: PixRecorrencia): string | null {
  if (recorrencia === 'unica') return null
  const d = parseDia(dia)
  return toDia(recorrencia === 'semanal' ? addDays(d, 7) : addMonths(d, 1))
}

/**
 * Envios de um agendamento a partir da próxima data, respeitando a data final.
 * `ate` limita a lista (padrão: `n` envios).
 */
export function enviosDe(a: PixAgendamento, opts: { n?: number; ate?: string } = {}): string[] {
  const n = opts.n ?? 3
  const out: string[] = []
  let dia: string | null = a.data
  while (dia && out.length < (opts.ate ? 400 : n)) {
    if (a.ate && dia > a.ate) break
    if (opts.ate && dia > opts.ate) break
    out.push(dia)
    dia = proximaData(dia, a.recorrencia)
  }
  return out
}

export const ativos = (d: PixDados) =>
  d.agendamentos.filter((a) => a.status === 'ativo').sort((a, b) => a.data.localeCompare(b.data))

export const cancelados = (d: PixDados) =>
  d.agendamentos
    .filter((a) => a.status === 'cancelado')
    .sort((a, b) => a.data.localeCompare(b.data))

/** Resumo do topo: quantos estão ativos, quantas recorrências e o total dos próximos 30 dias. */
export function resumoAgenda(d: PixDados, now = new Date()) {
  const lista = ativos(d)
  const fim = toDia(addDays(hoje(now), PERIODO_DIAS))
  let total = 0
  let envios = 0
  for (const a of lista) {
    const datas = enviosDe(a, { ate: fim })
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

/* ---------------- ações que a base ainda não tem ---------------- */

/*
 * A base (src/demo/pix.ts) não pode ser editada pelos agentes e só tem agendar e cancelar.
 * Editar e pular um envio gravam no mesmo lugar da base (localStorage "ib:pix:<conta>",
 * versão 1) e avisam as telas pelo evento "storage", que a base já escuta.
 * Proposta no relatório: a base absorver `atualizarAgendamento` e esta parte sai daqui.
 */
const PIX_VERSION = 1
const pixKey = (accountId: string) => `ib:pix:${accountId}`

function gravar(accountId: string, next: PixDados) {
  const key = pixKey(accountId)
  try {
    localStorage.setItem(key, JSON.stringify({ v: PIX_VERSION, data: next }))
  } catch {
    return false
  }
  window.dispatchEvent(new StorageEvent('storage', { key }))
  return true
}

export type AgendamentoEdicao = Partial<
  Pick<
    PixAgendamento,
    'contatoNome' | 'chave' | 'valor' | 'data' | 'recorrencia' | 'ate' | 'descricao'
  >
>

/** Muda um agendamento ativo (editar ou mover a data). Devolve o agendamento novo. */
export function atualizarAgendamento(
  accountId: string,
  id: string,
  patch: AgendamentoEdicao,
): PixAgendamento | null {
  const d = readPix(accountId)
  const atual = d?.agendamentos.find((a) => a.id === id && a.status === 'ativo')
  if (!d || !atual) return null
  const novo: PixAgendamento = {
    ...atual,
    ...patch,
    valor: Math.round((patch.valor ?? atual.valor) * 100) / 100,
  }
  if (novo.recorrencia === 'unica' || !novo.ate) delete novo.ate
  if (!novo.descricao) delete novo.descricao
  const ok = gravar(accountId, {
    ...d,
    agendamentos: d.agendamentos.map((a) => (a.id === id ? novo : a)),
  })
  return ok ? novo : null
}

/**
 * Cancela só o próximo envio: a recorrência pula para a data seguinte. Se não houver
 * próxima (Pix único ou passou da data final), o agendamento inteiro é cancelado.
 * Devolve a nova data, ou null quando cancelou tudo.
 */
export function pularEnvio(accountId: string, id: string): string | null {
  const a = readPix(accountId)?.agendamentos.find((x) => x.id === id)
  if (!a) return null
  const seguinte = proximaData(a.data, a.recorrencia)
  if (!seguinte || (a.ate && seguinte > a.ate)) {
    cancelarAgendamento(accountId, id)
    return null
  }
  atualizarAgendamento(accountId, id, { data: seguinte })
  return seguinte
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
