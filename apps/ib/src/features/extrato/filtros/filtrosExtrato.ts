import { addYears, formatISO, parseISO, subDays } from 'date-fns'
import { z } from 'zod'
import {
  canalLancamentoSchema,
  listarLancamentosSchema,
  movimentoLancamentoSchema,
  type FiltrosLancamentos,
} from '@/servicos/contratos/lancamentos'

export const canaisExtrato = canalLancamentoSchema.options
export const tiposExtrato = [
  { value: 'tudo', label: 'Tudo' },
  { value: 'entradas', label: 'Entradas' },
  { value: 'saidas', label: 'Saídas' },
  { value: 'futuros', label: 'Futuros' },
] as const
export const periodosExtrato = [
  { value: '7', label: 'Últimos 7 dias' },
  { value: '15', label: 'Últimos 15 dias' },
  { value: '30', label: 'Últimos 30 dias' },
  { value: '90', label: 'Últimos 90 dias' },
  { value: 'personalizado', label: 'Personalizado' },
] as const

const periodoSchema = z.enum(['7', '15', '30', '90', 'personalizado'])
const valorSchema = z.string().regex(/^\d{1,12}(?:[,.]\d{1,2})?$/)
const diaSchema = z.iso.date()

export type TipoExtrato = z.infer<typeof movimentoLancamentoSchema>
export type PeriodoExtrato = z.infer<typeof periodoSchema>

export interface FiltrosExtrato {
  periodo: PeriodoExtrato
  de?: string
  ate?: string
  tipo: TipoExtrato
  canais: (typeof canaisExtrato)[number][]
  min: string
  max: string
  q: string
}

export function diaExtrato(data: Date | string) {
  return formatISO(typeof data === 'string' ? parseISO(data) : data, { representation: 'date' })
}

export function periodoExtrato(periodo: Exclude<PeriodoExtrato, 'personalizado'>, hoje: Date) {
  return { de: diaExtrato(subDays(hoje, Number(periodo) - 1)), ate: diaExtrato(hoje) }
}

export function valorFiltro(entrada: string) {
  return valorSchema.safeParse(entrada).success ? Number(entrada.replace(',', '.')) : undefined
}

export function erroDatas({ de, ate }: Pick<FiltrosExtrato, 'de' | 'ate'>) {
  if (!diaSchema.safeParse(de).success || !diaSchema.safeParse(ate).success || !de || !ate) return
  if (ate < de) return 'A data final vem antes da inicial.'
  if (ate > diaExtrato(addYears(parseISO(de), 1))) return 'Escolha um período de até 1 ano.'
}

export function erroValor(filtros: Pick<FiltrosExtrato, 'min' | 'max'>, campo: 'min' | 'max') {
  if (filtros[campo] && valorFiltro(filtros[campo]) === undefined) return 'Informe um valor válido.'
  const min = valorFiltro(filtros.min)
  const max = valorFiltro(filtros.max)
  if (campo === 'max' && min !== undefined && max !== undefined && max < min) {
    return 'O máximo deve ser igual ou maior que o mínimo.'
  }
}

export function lerFiltrosExtrato(params: URLSearchParams, hoje: Date): FiltrosExtrato {
  const de = diaSchema.safeParse(params.get('de')).data
  const ate = diaSchema.safeParse(params.get('ate')).data
  const valido = de && ate && !erroDatas({ de, ate })
  const periodoParam = periodoSchema.safeParse(params.get('periodo')).data
  const periodo = valido ? (periodoParam ?? 'personalizado') : '30'
  const tipo = movimentoLancamentoSchema.safeParse(params.get('tipo')).data ?? 'tudo'
  const canais = canaisExtrato.filter((canal) => params.getAll('canal').includes(canal))
  const min = valorSchema.safeParse(params.get('min')).data ?? ''
  const max = valorSchema.safeParse(params.get('max')).data ?? ''
  const q = (params.get('q') ?? '').trim().slice(0, 500)

  return {
    periodo,
    ...(valido ? { de, ate } : periodoExtrato('30', hoje)),
    tipo,
    canais,
    min,
    max: erroValor({ min, max }, 'max') ? '' : max,
    q,
  }
}

export function gravarFiltrosExtrato(filtros: FiltrosExtrato, hoje: Date) {
  const params = new URLSearchParams()
  if (!periodoPadrao(filtros, hoje)) {
    if (filtros.de) params.set('de', filtros.de)
    if (filtros.ate) params.set('ate', filtros.ate)
    params.set('periodo', filtros.periodo)
  }
  if (filtros.tipo !== 'tudo') params.set('tipo', filtros.tipo)
  for (const canal of filtros.canais) params.append('canal', canal)
  if (filtros.min) params.set('min', filtros.min)
  if (filtros.max) params.set('max', filtros.max)
  if (filtros.q.trim()) params.set('q', filtros.q.trim())
  return params
}

function periodoPadrao(filtros: FiltrosExtrato, hoje: Date) {
  const padrao = periodoExtrato('30', hoje)
  return filtros.periodo === '30' && filtros.de === padrao.de && filtros.ate === padrao.ate
}

export function filtrosDoServico(conta: string, filtros: FiltrosExtrato): FiltrosLancamentos {
  return listarLancamentosSchema.parse({
    conta,
    de: filtros.de,
    ate: filtros.ate,
    movimento: filtros.tipo,
    canais: filtros.canais,
    min: valorFiltro(filtros.min),
    max: valorFiltro(filtros.max),
    q: filtros.q || undefined,
    incluirFuturosAposFim: filtros.periodo !== 'personalizado',
  })
}
