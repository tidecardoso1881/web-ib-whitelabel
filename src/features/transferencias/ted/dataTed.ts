import { addDays, format, isWeekend, startOfDay } from 'date-fns'

const calendarioBancario = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const relogioBancario = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  hourCycle: 'h23',
})

/** Datas do calendário escolhem um dia. O instante e o corte são medidos em São Paulo. */
export function horarioTed(agora: Date) {
  const hoje = new Date(`${calendarioBancario.format(agora)}T00:00:00`)
  const foraDoHorario = Number(relogioBancario.format(agora)) >= 17
  const primeiraData = proximoDiaUtil(hoje)
  const adiada = foraDoHorario || isWeekend(hoje)
  return { hoje, foraDoHorario, primeiraData, adiada }
}

function proximoDiaUtil(dia: Date): Date {
  const proximo = addDays(dia, 1)
  return isWeekend(proximo) ? proximoDiaUtil(proximo) : proximo
}

export function erroDeAgendamento(data: Date | undefined, hoje: Date) {
  if (!data) return 'Informe a data da transferência.'
  if (startOfDay(data) <= hoje) return 'Escolha uma data futura.'
  if (isWeekend(data)) return 'Escolha um dia útil, de segunda a sexta.'
}

export const diaIsoTed = (data: Date) => format(data, 'yyyy-MM-dd')
