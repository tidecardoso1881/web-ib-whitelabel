import { useEffect, useState } from 'react'
import { findAccount, type DemoAccount } from './usuarios'

/**
 * Dados fictícios de cada conta para a Home. Tudo sai da mesma conta, então o saldo do
 * topo é o mesmo do Extrato. Nomes de empresas e pessoas são inventados.
 */
export type Periodo = '7' | '15' | '30' | 'futuros'

export interface Movimento {
  id: string
  dia: 'hoje' | 'ontem'
  descricao: string
  valor: number
}

export interface DadosConta {
  saldo: number
  extrato: Record<Periodo, { entradas: number; saidas: number }>
  movimentos: Movimento[]
  /** null: a conta não usa cobrança (aparece a versão vazia do card). */
  cobranca: Record<
    '7' | '15' | '30' | 'total',
    { pagos: number; vencidos: number; aVencer: number }
  > | null
  multicontas: { saldoTotal: number; contas: number; agendadas: number; valorAgendado: number }
  limites: Record<'PIX' | 'TED' | 'Pagamentos' | 'Saque', { pj: number; pf: number }>
  pix: { cnpj: string; chaves: { tipo: string; valor: string }[] }
  aprovacoes: { tipo: string; pendentes: number }[]
}

/** Escala da conta: as empresas maiores movimentam mais, com os mesmos formatos. */
function scale(account: DemoAccount) {
  return account.saldo / 248_930.15
}

const round = (v: number) => Math.round(v * 100) / 100

export function dadosDaConta(account: DemoAccount): DadosConta {
  const k = scale(account)
  const m = (v: number) => round(v * k)
  const pequena = account.id === 'atelie-verde'
  return {
    saldo: account.saldo,
    extrato: {
      '7': { entradas: m(98_420.1), saidas: m(41_380.55) },
      '15': { entradas: m(186_302.4), saidas: m(97_115.2) },
      '30': { entradas: m(345_742.56), saidas: m(162_987.12) },
      futuros: { entradas: m(52_300), saidas: m(38_940.7) },
    },
    movimentos: [
      { id: 'm1', dia: 'hoje', descricao: 'Pix recebido · Comercial Sol', valor: m(1_250) },
      { id: 'm2', dia: 'hoje', descricao: 'Boleto pago · Fornecedor Alfa', valor: -m(3_480.9) },
      { id: 'm3', dia: 'hoje', descricao: 'TED recebida · Mercado Leste', valor: m(12_900) },
      { id: 'm4', dia: 'ontem', descricao: 'Folha de pagamento', valor: -m(28_400) },
      { id: 'm5', dia: 'ontem', descricao: 'Pix recebido · Padaria Aurora', valor: m(640.5) },
      { id: 'm6', dia: 'ontem', descricao: 'Tarifa do pacote', valor: -m(89.9) },
    ],
    cobranca: pequena
      ? null
      : {
          '7': { pagos: m(38_200), vencidos: m(6_150), aVencer: m(61_900) },
          '15': { pagos: m(74_850), vencidos: m(12_480), aVencer: m(118_300) },
          '30': { pagos: m(147_328), vencidos: m(31_162), aVencer: m(247_450) },
          total: { pagos: m(512_940), vencidos: m(58_710), aVencer: m(247_450) },
        },
    multicontas: {
      saldoTotal: m(3_683_981.5),
      contas: pequena ? 2 : Math.max(3, Math.round(12 * k)),
      agendadas: pequena ? 4 : Math.round(100 * k),
      valorAgendado: m(98_619),
    },
    limites: {
      PIX: { pj: m(28_171), pf: m(15_000) },
      TED: { pj: m(50_000), pf: m(20_000) },
      Pagamentos: { pj: m(80_000), pf: m(10_000) },
      Saque: { pj: m(5_000), pf: m(2_000) },
    },
    pix: {
      cnpj: account.cnpj,
      chaves: [
        { tipo: 'CNPJ', valor: account.cnpj },
        { tipo: 'E-mail', valor: `financeiro@${account.id}.exemplo.com.br` },
        { tipo: 'Celular', valor: '(11) 90000-0000' },
      ],
    },
    aprovacoes: pequena
      ? []
      : [
          { tipo: 'Transferências e pagamentos', pendentes: Math.round(9 * k) },
          { tipo: 'Instrução de cobrança', pendentes: Math.round(32 * k) },
          { tipo: 'Troca de cedente · envio', pendentes: Math.round(12 * k) },
          { tipo: 'Troca de cedente · recebimento', pendentes: Math.round(5 * k) },
        ],
  }
}

/** Atraso de carregamento simulado (zero nos testes, para não esperar). */
export const demoDelay = { min: 400, max: 800 }

/** Dados da conta escolhida, depois de um "carregando" curto como numa API de verdade. */
export function useDadosConta(accountId: string | null | undefined): DadosConta | null {
  const [state, setState] = useState<{ id: string; dados: DadosConta } | null>(null)
  useEffect(() => {
    const account = findAccount(accountId)
    if (!account) return
    const wait = demoDelay.min + Math.random() * (demoDelay.max - demoDelay.min)
    const t = window.setTimeout(
      () => setState({ id: account.id, dados: dadosDaConta(account) }),
      wait,
    )
    return () => window.clearTimeout(t)
  }, [accountId])
  return state && state.id === accountId ? state.dados : null
}
