// COB-E1: valor a pagar do boleto (SDD-07 CB-20 a CB-22). Função pura: recebe a data contábil de
// hoje e o conjunto de feriados nacionais, nunca lê relógio nem banco. Dinheiro em centavos
// inteiros; cada encargo é arredondado uma vez, metade para o par (SDD-00 R-03, RC-21, V3).

/** Base de dias dos juros (P156 pergunta 5; recomendação do SDD-07 4.7: `baseJurosDias: 30`). */
export const BASE_JUROS_DIAS = 30n

export interface EncargosDoBoleto {
  /** Valor da versão de registro vigente. */
  valorCentavos: number
  /** Vencimento como informado (pode cair em dia não útil, CB-06). */
  vencimento: string
  jurosPbMes: number
  multaPb: number
  descontoPb: number
  descontoAte: string | null
}

const DIA_EM_MS = 86_400_000
const emMs = (data: string) => Date.parse(data + 'T00:00:00Z')
const deMs = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** Dias corridos de `de` até `ate` (negativo se `ate` vem antes). */
export const diasEntre = (de: string, ate: string) => Math.round((emMs(ate) - emMs(de)) / DIA_EM_MS)

/** Divisão inteira de não negativos, arredondando metade para o par. */
export function dividirArredondando(numerador: bigint, denominador: bigint): bigint {
  const quociente = numerador / denominador
  const dobro = (numerador % denominador) * 2n
  if (dobro > denominador) return quociente + 1n
  if (dobro === denominador) return quociente % 2n === 0n ? quociente : quociente + 1n
  return quociente
}

/** Sábado, domingo e feriado nacional não são dias úteis (CB-06). */
export function ehDiaUtil(data: string, feriados: ReadonlySet<string>) {
  const diaDaSemana = new Date(emMs(data)).getUTCDay()
  return diaDaSemana !== 0 && diaDaSemana !== 6 && !feriados.has(data)
}

/** O próprio dia, se útil; senão o próximo dia útil (`vencimentoEfetivo`, CB-20). */
export function proximoDiaUtil(data: string, feriados: ReadonlySet<string>) {
  let atual = emMs(data)
  while (!ehDiaUtil(deMs(atual), feriados)) atual += DIA_EM_MS
  return deMs(atual)
}

export const vencimentoEfetivo = proximoDiaUtil

/** Valor a pagar em `hoje` (data contábil), em centavos inteiros (CB-20). */
export function valorAPagar(
  boleto: EncargosDoBoleto,
  hoje: string,
  feriados: ReadonlySet<string>,
): number {
  const valor = BigInt(boleto.valorCentavos)
  if (boleto.descontoPb > 0 && boleto.descontoAte !== null && hoje <= boleto.descontoAte)
    return Number(valor - dividirArredondando(valor * BigInt(boleto.descontoPb), 10_000n))
  if (hoje <= proximoDiaUtil(boleto.vencimento, feriados)) return Number(valor)
  // Os dias contam do vencimento gravado, não do efetivo (CB-20).
  const dias = BigInt(diasEntre(boleto.vencimento, hoje))
  const multa = dividirArredondando(valor * BigInt(boleto.multaPb), 10_000n)
  const juros = dividirArredondando(
    valor * BigInt(boleto.jurosPbMes) * dias,
    10_000n * BASE_JUROS_DIAS,
  )
  return Number(valor + multa + juros)
}
