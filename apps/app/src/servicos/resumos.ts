import type { Periodo } from '../ui/ChipsPeriodo'

/**
 * Resumos simulados da tela Início. O BFF ainda não expõe estes números, então eles saem
 * daqui, sempre iguais para a mesma conta e o mesmo período, para a demonstração ser repetível.
 */
export interface Agendadas {
  quantidade: number
  valor: number
}
export interface TransacoesDoPeriodo {
  entradas: number
  saidas: number
  agendadas: Agendadas
}
export interface LinhaCobranca {
  boletos: number
  valor: number
}
export interface ResumoCobranca {
  emitidas: LinhaCobranca
  vencidos: LinhaCobranca
  pagos: LinhaCobranca
  aVencer: LinhaCobranca
}
export interface ResumosInicio {
  transacoes: Record<Periodo, { realizadas: TransacoesDoPeriodo; pix: TransacoesDoPeriodo }>
  cobranca: Record<Periodo, ResumoCobranca>
  aprovacoes: number
  avisos: number
}

export const usuarioDemo = { nome: 'Marina Duarte' }
export const avisosNovos = 3

const periodos: readonly Periodo[] = [7, 15, 30, 60]
const escala: Record<Periodo, number> = { 7: 1, 15: 2.1, 30: 4.3, 60: 8.4 }
const fatoresDaConta: Record<string, number> = { atlas: 1, 'nova-rota': 2.4, 'atelie-verde': 0.3 }

function fatorDaConta(conta: string) {
  const conhecido = fatoresDaConta[conta]
  if (conhecido) return conhecido
  let soma = 0
  for (const letra of conta) soma += letra.charCodeAt(0)
  return 0.5 + (soma % 10) / 10
}
const centavos = (valor: number) => Math.round(valor * 100) / 100
const quantidade = (valor: number) => Math.max(1, Math.round(valor))

// Valores de referência dos últimos 7 dias da conta Atlas.
const base = {
  realizadas: { entradas: 345742.56, saidas: 301118.4, agendadas: [210, 39568] },
  pix: { entradas: 158204.9, saidas: 121730.15, agendadas: [64, 12840.5] },
  emitidas: [341, 184320.75],
  vencidos: [27, 15840.2],
  pagos: [432, 162150.9],
  aVencer: [682, 293600],
} as const

function transacoes(
  modelo: (typeof base)['realizadas'] | (typeof base)['pix'],
  fator: number,
): TransacoesDoPeriodo {
  const [qtd, valor] = modelo.agendadas
  return {
    entradas: centavos(modelo.entradas * fator),
    saidas: centavos(modelo.saidas * fator),
    agendadas: { quantidade: quantidade(qtd * fator), valor: centavos(valor * fator) },
  }
}
function linha([boletos, valor]: readonly [number, number], fator: number): LinhaCobranca {
  return { boletos: quantidade(boletos * fator), valor: centavos(valor * fator) }
}

export function montarResumos(conta: string): ResumosInicio {
  const fatorConta = fatorDaConta(conta)
  const resultado = { transacoes: {}, cobranca: {} } as Pick<
    ResumosInicio,
    'transacoes' | 'cobranca'
  >
  for (const periodo of periodos) {
    const fator = escala[periodo] * fatorConta
    resultado.transacoes[periodo] = {
      realizadas: transacoes(base.realizadas, fator),
      pix: transacoes(base.pix, fator),
    }
    resultado.cobranca[periodo] = {
      emitidas: linha(base.emitidas, fator),
      vencidos: linha(base.vencidos, fator),
      pagos: linha(base.pagos, fator),
      aVencer: linha(base.aVencer, fatorConta),
    }
  }
  return { ...resultado, aprovacoes: quantidade(10 * fatorConta), avisos: avisosNovos }
}

/** Simula a consulta: a espera curta existe para mostrar o estado de carregamento. */
export async function carregarResumos(conta: string, latencia = 450) {
  await new Promise((resolver) => setTimeout(resolver, latencia))
  return montarResumos(conta)
}

export const duracaoDoToken = 30

/** Código de seis dígitos da demonstração, renovado a cada 30 segundos. Não vale para operações. */
export function tokenDemo(agora: number) {
  const segundos = Math.floor(agora / 1000)
  const janela = Math.floor(segundos / duracaoDoToken)
  const mistura = Math.imul(janela ^ 0x9e3779b9, 0x85ebca6b) >>> 0
  return {
    codigo: String(mistura % 1_000_000).padStart(6, '0'),
    restante: duracaoDoToken - (segundos % duracaoDoToken),
  }
}
