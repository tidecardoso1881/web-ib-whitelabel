import { useEffect, useState } from 'react'
import { findAccount, type DemoAccount } from './usuarios'

/**
 * Dados fictícios de cada conta para a Home. Tudo sai da mesma conta, então o saldo do
 * topo é o mesmo do Extrato. Nomes de empresas e pessoas são inventados.
 */
export type Periodo = '7' | '15' | '30' | 'futuros'
export type Curto = '7' | '15' | '30'
export type Canal = 'Pix' | 'TED' | 'TEF' | 'Pagamentos'

export interface Movimento {
  id: string
  dia: 'hoje' | 'ontem'
  canal: Canal
  /** Ex.: "Pix recebido", "TED enviada". */
  tipo: string
  contraparte: string
  valor: number
  /** O que dá para fazer na linha: ver o comprovante ou devolver (Pix recebido). */
  acao?: 'comprovante' | 'devolver'
}

export interface Linha {
  rotulo: string
  valor: number
}

export interface LimiteLado {
  total: number
  disponivel: number
  cadastrados: number
  naoCadastrados: number
}

export interface DadosConta {
  saldo: number
  extrato: Record<Periodo, { entradas: number; saidas: number }>
  movimentos: Movimento[]
  /** null: a conta não usa cobrança (aparece a versão vazia do card). */
  cobranca: {
    periodos: Record<
      Curto | 'total',
      { emitidas: number; pagos: number; vencidos: number; aVencer: number }
    >
    indices: { liquidez: number; ticketMedio: number; pmrDias: number }
    inadimplencia: { rotulo: string; pct: number }[]
    carteira: {
      anterior: { data: string; qtd: number; valor: number }
      linhas: { rotulo: string; qtd: number; valor: number }[]
      atual: { data: string; qtd: number; valor: number }
    }
  } | null
  transferencias: { id: string; canal: 'Pix' | 'TED' | 'TEF'; para: string; valor: number }[]
  resumoSaidas: Record<Curto, Linha[]>
  dda: Record<
    'aVencer' | 'vencidos',
    { id: string; beneficiario: string; vencimento: string; valor: number }[]
  >
  resumoPagamentos: Record<Curto, Linha[]>
  multicontas: {
    saldoTotal: number
    contas: number
    agendadas: number
    valorAgendado: number
    semana: { dia: string; entradas: number; saidas: number }[]
    proximas: Record<Curto, Linha[]>
  }
  limites: {
    periodo: string
    tipos: Record<
      'Pix' | 'TED' | 'TEF' | 'Pagamentos' | 'Saque' | 'Compras',
      { pj: LimiteLado; pf: LimiteLado }
    >
    horarios: { rotulo: string; faixa: string }[]
  }
  pix: {
    cnpj: string
    chaves: { tipo: string; valor: string }[]
    qrcodes: { id: string; tipo: string; valor: number }[]
    resumo: Record<Curto | '60', Linha[]>
  }
  aprovacoes: { tipo: string; pendentes: number }[]
}

/** Escala da conta: as empresas maiores movimentam mais, com os mesmos formatos. */
function scale(account: DemoAccount) {
  return account.saldo / 248_930.15
}

const round = (v: number) => Math.round(v * 100) / 100

/** Data fictícia relativa a hoje, no formato dd/mm/aaaa. */
function dia(offset: number) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('pt-BR')
}

export function dadosDaConta(account: DemoAccount): DadosConta {
  const k = scale(account)
  const m = (v: number) => round(v * k)
  const n = (v: number) => Math.max(1, Math.round(v * Math.sqrt(k)))
  const pequena = account.id === 'atelie-verde'
  const lado = (total: number, disp: number, cad: number, nao: number): LimiteLado => ({
    total: m(total),
    disponivel: m(disp),
    cadastrados: m(cad),
    naoCadastrados: m(nao),
  })
  const resumo = (f: number, linhas: [string, number, number][]) =>
    linhas.map(([rotulo, qtd, valor]) => ({
      rotulo: `${n(qtd * f)} ${rotulo}`,
      valor: m(valor * f),
    }))
  return {
    saldo: account.saldo,
    extrato: {
      '7': { entradas: m(98_420.1), saidas: m(41_380.55) },
      '15': { entradas: m(186_302.4), saidas: m(97_115.2) },
      '30': { entradas: m(345_742.56), saidas: m(162_987.12) },
      futuros: { entradas: m(52_300), saidas: m(38_940.7) },
    },
    movimentos: [
      {
        id: 'm1',
        dia: 'hoje',
        canal: 'TED',
        tipo: 'TED enviada',
        contraparte: 'Fornecedor Alfa Ltda.',
        valor: -m(5_200),
        acao: 'comprovante',
      },
      {
        id: 'm2',
        dia: 'hoje',
        canal: 'Pix',
        tipo: 'Pix recebido',
        contraparte: 'Comercial Sol Ltda.',
        valor: m(3_450),
        acao: 'devolver',
      },
      {
        id: 'm3',
        dia: 'hoje',
        canal: 'Pix',
        tipo: 'Pix enviado por QR code',
        contraparte: 'Carla Mendes',
        valor: -m(7_800),
        acao: 'comprovante',
      },
      {
        id: 'm4',
        dia: 'hoje',
        canal: 'TEF',
        tipo: 'TEF recebida',
        contraparte: 'Mercado Leste Ltda.',
        valor: m(3_450),
      },
      {
        id: 'm5',
        dia: 'hoje',
        canal: 'Pagamentos',
        tipo: 'Pagamento realizado',
        contraparte: 'Transportes Rota Norte',
        valor: -m(5_200),
        acao: 'comprovante',
      },
      {
        id: 'm6',
        dia: 'hoje',
        canal: 'Pix',
        tipo: 'Pix recebido por QR code',
        contraparte: 'Carla Mendes',
        valor: m(2_300),
        acao: 'comprovante',
      },
      {
        id: 'm7',
        dia: 'ontem',
        canal: 'TED',
        tipo: 'TED enviada',
        contraparte: 'Fornecedor Alfa Ltda.',
        valor: -m(5_200),
        acao: 'comprovante',
      },
      {
        id: 'm8',
        dia: 'ontem',
        canal: 'Pix',
        tipo: 'Pix enviado',
        contraparte: 'João Ribeiro',
        valor: -m(8_400),
        acao: 'comprovante',
      },
      {
        id: 'm9',
        dia: 'ontem',
        canal: 'Pix',
        tipo: 'Pix devolvido',
        contraparte: 'Fornecedor Alfa Ltda.',
        valor: m(5_600),
      },
      {
        id: 'm10',
        dia: 'ontem',
        canal: 'Pix',
        tipo: 'Pix enviado por QR code',
        contraparte: 'Energia Clara S.A.',
        valor: -m(9_000),
        acao: 'comprovante',
      },
    ],
    cobranca: pequena
      ? null
      : {
          periodos: {
            '7': { emitidas: m(132_500), pagos: m(38_200), vencidos: m(6_150), aVencer: m(61_900) },
            '15': {
              emitidas: m(241_800),
              pagos: m(74_850),
              vencidos: m(12_480),
              aVencer: m(118_300),
            },
            '30': {
              emitidas: m(425_940),
              pagos: m(147_328),
              vencidos: m(31_162),
              aVencer: m(247_450),
            },
            total: {
              emitidas: m(818_400),
              pagos: m(512_940),
              vencidos: m(58_710),
              aVencer: m(247_450),
            },
          },
          indices: { liquidez: m(152_450), ticketMedio: m(2_492.68), pmrDias: 10 },
          inadimplencia: [
            { rotulo: 'Vencidos / Carteira total', pct: 10 },
            { rotulo: 'Vencidos / Carteira ativa', pct: 18 },
            { rotulo: 'Vencidos + a vencer / Carteira ativa', pct: 34 },
          ],
          carteira: {
            anterior: { data: dia(-1), qtd: n(100), valor: m(100_000) },
            linhas: [
              { rotulo: 'Emitidos', qtd: n(150), valor: m(150_000) },
              { rotulo: 'Cancelados', qtd: n(20), valor: m(20_000) },
              { rotulo: 'Pagos', qtd: n(75), valor: m(75_000) },
            ],
            atual: { data: dia(0), qtd: n(155), valor: m(155_000) },
          },
        },
    transferencias: [
      { id: 't1', canal: 'TED', para: 'Fornecedor Alfa Ltda.', valor: -m(5_200) },
      { id: 't2', canal: 'Pix', para: 'Carla Mendes', valor: -m(200) },
      { id: 't3', canal: 'TEF', para: 'Energia Clara S.A.', valor: -m(50_000) },
      { id: 't4', canal: 'Pix', para: 'João Ribeiro', valor: -m(3_400) },
      { id: 't5', canal: 'TEF', para: 'Comercial Sol Ltda.', valor: -m(50_000) },
      { id: 't6', canal: 'Pix', para: 'Transportes Rota Norte', valor: -m(3_400) },
      { id: 't7', canal: 'TED', para: 'Clínica Bem Viver', valor: -m(129_900) },
      { id: 't8', canal: 'TEF', para: 'Energia Clara S.A.', valor: -m(50_000) },
    ],
    resumoSaidas: {
      '7': resumo(1, [
        ['Pix', 78, 98_619],
        ['TEF', 64, 52_729],
        ['TED', 42, 39_568],
        ['transações agendadas', 12, 26_940],
      ]),
      '15': resumo(2.1, [
        ['Pix', 78, 98_619],
        ['TEF', 64, 52_729],
        ['TED', 42, 39_568],
        ['transações agendadas', 12, 26_940],
      ]),
      '30': resumo(4.3, [
        ['Pix', 78, 98_619],
        ['TEF', 64, 52_729],
        ['TED', 42, 39_568],
        ['transações agendadas', 12, 26_940],
      ]),
    },
    dda: {
      aVencer: [
        'Gráfica Prisma Ltda.',
        'Energia Clara S.A.',
        'Comercial Sol Ltda.',
        'Clínica Bem Viver',
        'Fornecedor Alfa Ltda.',
        'Transportes Rota Norte',
        'Mercado Leste Ltda.',
        'Gráfica Prisma Ltda.',
      ].map((beneficiario, i) => ({
        id: `d${i}`,
        beneficiario,
        vencimento: dia(3 + i * 2),
        valor: m(1_850 + i * 640),
      })),
      vencidos: ['Transportes Rota Norte', 'Energia Clara S.A.', 'Mercado Leste Ltda.'].map(
        (beneficiario, i) => ({
          id: `v${i}`,
          beneficiario,
          vencimento: dia(-2 - i * 3),
          valor: m(980 + i * 1_210),
        }),
      ),
    },
    resumoPagamentos: {
      '7': resumo(1, [
        ['boletos', 23, 98_619],
        ['tributos', 7, 52_729],
        ['concessionárias', 5, 39_568],
        ['pagamentos agendados', 15, 26_940],
      ]),
      '15': resumo(2, [
        ['boletos', 23, 98_619],
        ['tributos', 7, 52_729],
        ['concessionárias', 5, 39_568],
        ['pagamentos agendados', 15, 26_940],
      ]),
      '30': resumo(4, [
        ['boletos', 23, 98_619],
        ['tributos', 7, 52_729],
        ['concessionárias', 5, 39_568],
        ['pagamentos agendados', 15, 26_940],
      ]),
    },
    multicontas: {
      saldoTotal: m(3_683_981.5),
      contas: pequena ? 2 : Math.max(3, Math.round(12 * k)),
      agendadas: pequena ? 4 : Math.round(100 * k),
      valorAgendado: m(98_619),
      semana: [
        ['Dom', 18, 9],
        ['Seg', 26, 14],
        ['Ter', 58, 22],
        ['Qua', 49, 31],
        ['Qui', 21, 38],
        ['Sex', 44, 27],
        ['Sáb', 52, 30],
      ].map(([d, e, s]) => ({
        dia: d as string,
        entradas: m((e as number) * 5_600),
        saidas: m((s as number) * 5_600),
      })),
      proximas: {
        '7': resumo(1, [
          ['Pix', 78, 98_619],
          ['TEF', 64, 52_729],
          ['TED', 42, 39_568],
          ['pagamentos', 12, 26_940],
        ]),
        '15': resumo(1.8, [
          ['Pix', 78, 98_619],
          ['TEF', 64, 52_729],
          ['TED', 42, 39_568],
          ['pagamentos', 12, 26_940],
        ]),
        '30': resumo(3.5, [
          ['Pix', 78, 98_619],
          ['TEF', 64, 52_729],
          ['TED', 42, 39_568],
          ['pagamentos', 12, 26_940],
        ]),
      },
    },
    limites: {
      periodo: '6h às 18h59',
      tipos: {
        Pix: { pj: lado(50_000, 28_171, 10_000, 5_000), pf: lado(25_000, 15_000, 5_000, 1_000) },
        TED: { pj: lado(100_000, 74_300, 50_000, 20_000), pf: lado(40_000, 31_500, 20_000, 5_000) },
        TEF: {
          pj: lado(150_000, 121_000, 80_000, 30_000),
          pf: lado(50_000, 42_000, 25_000, 8_000),
        },
        Pagamentos: {
          pj: lado(80_000, 51_250, 40_000, 40_000),
          pf: lado(20_000, 12_800, 10_000, 10_000),
        },
        Saque: { pj: lado(5_000, 5_000, 2_000, 2_000), pf: lado(2_000, 1_400, 1_000, 1_000) },
        Compras: {
          pj: lado(30_000, 18_600, 15_000, 15_000),
          pf: lado(10_000, 7_200, 5_000, 5_000),
        },
      },
      horarios: [
        { rotulo: 'Diurno', faixa: '6h às 18h59' },
        { rotulo: 'Noturno', faixa: '19h às 5h59' },
      ],
    },
    pix: {
      cnpj: account.cnpj,
      chaves: [
        { tipo: 'CNPJ', valor: account.cnpj },
        { tipo: 'E-mail', valor: `pix@${account.id}.exemplo.com.br` },
        { tipo: 'Celular', valor: '(11) 90000-0000' },
      ],
      qrcodes: [
        { id: 'q1', tipo: 'Cobrança', valor: m(12_000) },
        { id: 'q2', tipo: 'Dinâmico', valor: m(39_000) },
        { id: 'q3', tipo: 'Dinâmico', valor: m(50_000) },
      ],
      resumo: {
        '7': resumo(1, [
          ['Pix recebidos', 78, 98_619],
          ['Pix enviados', 64, 52_729],
          ['Pix agendados', 42, 39_568],
        ]),
        '15': resumo(2, [
          ['Pix recebidos', 78, 98_619],
          ['Pix enviados', 64, 52_729],
          ['Pix agendados', 42, 39_568],
        ]),
        '30': resumo(4, [
          ['Pix recebidos', 78, 98_619],
          ['Pix enviados', 64, 52_729],
          ['Pix agendados', 42, 39_568],
        ]),
        '60': resumo(8, [
          ['Pix recebidos', 78, 98_619],
          ['Pix enviados', 64, 52_729],
          ['Pix agendados', 42, 39_568],
        ]),
      },
    },
    aprovacoes: pequena
      ? []
      : [
          { tipo: 'Transferências e pagamentos', pendentes: Math.round(9 * k) },
          { tipo: 'Instrução de cobrança', pendentes: Math.round(32 * k) },
          { tipo: 'Troca de cedente · Envio', pendentes: Math.round(12 * k) },
          { tipo: 'Troca de cedente · Recebimento', pendentes: Math.round(5 * k) },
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
