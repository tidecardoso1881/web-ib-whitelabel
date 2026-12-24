// Calendário da cobrança (CB-06, D14). Funções puras sobre datas `AAAA-MM-DD`, sem fuso do servidor.

/** Data contábil de hoje, no fuso do parceiro (R-13). Recebe o instante: o relógio é de quem chama. */
export function dataContabil(instante: Date): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(instante)
}

export function somarDias(data: string, dias: number): string {
  return new Date(Date.parse(data + 'T00:00:00Z') + dias * 86_400_000).toISOString().slice(0, 10)
}

const fimDeSemana = (data: string) => [0, 6].includes(new Date(data + 'T00:00:00Z').getUTCDay())

/** Dia útil: segunda a sexta que não seja feriado nacional da tabela (feriado local não conta, CB-06). */
export function ehDiaUtil(data: string, feriados: ReadonlySet<string>): boolean {
  return !fimDeSemana(data) && !feriados.has(data)
}

/**
 * `proximoDiaUtil(data)` do CB-06: a própria data, se for dia útil; senão o primeiro dia útil depois.
 * Vencimento em dia não útil é aceito e vale até esse dia, sem encargo (D14).
 */
export function proximoDiaUtil(data: string, feriados: ReadonlySet<string>): string {
  let dia = data
  while (!ehDiaUtil(dia, feriados)) dia = somarDias(dia, 1)
  return dia
}
