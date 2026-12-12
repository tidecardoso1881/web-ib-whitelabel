const dia = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const hora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
})

/** "10/12/2026" (horário de Brasília). */
export const formatarDia = (iso: string) => dia.format(new Date(iso))
/** "09:30" (horário de Brasília). */
export const formatarHora = (iso: string) => hora.format(new Date(iso))
