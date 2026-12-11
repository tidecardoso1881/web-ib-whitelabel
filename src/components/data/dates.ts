import { format, isValid, parse, startOfDay, subDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/** Data no formato do Brasil: 15/08/2026. */
export const formatDate = (d: Date) => format(d, 'dd/MM/yyyy')

/** Lê "15/08/2026"; devolve undefined se a data não existir (ex.: 31/02). */
export function parseDate(text: string): Date | undefined {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(text)) return undefined
  const d = parse(text, 'dd/MM/yyyy', new Date())
  return isValid(d) && formatDate(d) === text ? d : undefined
}

/** Põe as barras enquanto a pessoa digita só números: "15082026" vira "15/08/2026". */
export function maskDate(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 8)
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/')
}

/** "agosto 2026" vira "Agosto 2026". */
export const monthTitle = (d: Date) => {
  const s = format(d, 'LLLL yyyy', { locale: ptBR })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export type PeriodPreset = 'hoje' | 'ontem' | '7' | '15' | '30' | 'personalizado'

export const periodPresets: { value: PeriodPreset; label: string }[] = [
  { value: 'hoje', label: 'Hoje' },
  { value: 'ontem', label: 'Ontem' },
  { value: '7', label: 'Últimos 7 dias' },
  { value: '15', label: 'Últimos 15 dias' },
  { value: '30', label: 'Últimos 30 dias' },
  { value: 'personalizado', label: 'Personalizado' },
]

export interface Period {
  preset: PeriodPreset
  from?: Date
  to?: Date
}

/** Datas de início e fim de um período pronto, contando a partir de hoje. */
export function presetRange(preset: Exclude<PeriodPreset, 'personalizado'>, today = new Date()) {
  const t = startOfDay(today)
  if (preset === 'hoje') return { from: t, to: t }
  if (preset === 'ontem') return { from: subDays(t, 1), to: subDays(t, 1) }
  return { from: subDays(t, Number(preset) - 1), to: t }
}

/** Texto curto do período, para o chip de filtro aplicado. */
export function periodLabel(p: Period) {
  if (p.preset !== 'personalizado') return periodPresets.find((x) => x.value === p.preset)!.label
  if (p.from && p.to) return `${formatDate(p.from)} a ${formatDate(p.to)}`
  return 'Personalizado'
}
