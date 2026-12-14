import { Info, ShieldCheck, ArrowLeftRight, ClipboardCheck, type LucideIcon } from 'lucide-react'
import type { Notificacao } from '@/servicos/contratos/notificacoes'

export type Filtro = 'todas' | 'naoLidas' | Notificacao['tipo']

export const FILTROS: { value: Filtro; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'naoLidas', label: 'Não lidas' },
  { value: 'transacoes', label: 'Transações' },
  { value: 'seguranca', label: 'Segurança' },
  { value: 'aprovacoes', label: 'Aprovações' },
  { value: 'avisos', label: 'Avisos' },
]

export const TIPO: Record<Notificacao['tipo'], { label: string; Icon: LucideIcon }> = {
  transacoes: { label: 'Transações', Icon: ArrowLeftRight },
  seguranca: { label: 'Segurança', Icon: ShieldCheck },
  aprovacoes: { label: 'Aprovações', Icon: ClipboardCheck },
  avisos: { label: 'Avisos', Icon: Info },
}

/** Parâmetros do serviço para cada filtro da tela. */
export function paramsDoFiltro(filtro: Filtro) {
  if (filtro === 'todas') return {}
  if (filtro === 'naoLidas') return { naoLidas: true }
  return { tipo: filtro }
}

const formatoData = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

/** "11/12/2026 12:20", no horário de Brasília. */
export const dataHora = (iso: string) => formatoData.format(new Date(iso)).replace(',', '')
