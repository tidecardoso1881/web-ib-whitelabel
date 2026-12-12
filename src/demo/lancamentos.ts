import { useMemo } from 'react'
import { dadosDaConta } from './conta'
import { registros } from './lancamentosRegistros'
import type { ContaId } from './lojaConta'
import { readPix, usePixDados, type PixDados } from './pix'
import { findAccount, type DemoAccount } from './usuarios'

export { registrarLancamento, type NovoLancamento } from './lancamentosRegistros'

export type CanalLancamento =
  'Pix' | 'TED' | 'TEF' | 'Boleto' | 'Convênio' | 'Cartão' | 'Crédito' | 'Cobrança' | 'Tarifa'

export interface Lancamento {
  id: string
  data: string
  canal: CanalLancamento
  tipo: string
  contraparte: string
  valor: number
  status: 'efetivado' | 'futuro' | 'cancelado'
  origem?: { modulo: string; id: string }
}

function historico(conta: DemoAccount) {
  const agora = new Date()
  function data(diasAtras: number, hora: number, minuto: number) {
    const d = new Date(agora)
    d.setDate(d.getDate() - diasAtras)
    d.setHours(hora, minuto, 0, 0)
    return d.toISOString()
  }

  const movimentos = dadosDaConta(conta).movimentos
  const iniciais = movimentos.map<Lancamento>((m, i) => ({
    id: m.id,
    data: m.dia === 'hoje' ? data(0, 0, 0) : data(1, 8, 59 - i),
    canal: m.canal === 'Pagamentos' ? 'Boleto' : m.canal,
    tipo: m.tipo,
    contraparte: m.contraparte,
    valor: m.valor,
    status: 'efetivado',
  }))
  const exemplos = [
    { canal: 'Boleto', tipo: 'Boleto pago', contraparte: 'Papelaria Fio Dourado', valor: -425.9 },
    {
      canal: 'Cartão',
      tipo: 'Compra no cartão',
      contraparte: 'Café Pátio das Flores',
      valor: -89.5,
    },
    {
      canal: 'Crédito',
      tipo: 'Parcela de crédito',
      contraparte: 'Crédito empresarial',
      valor: -983,
    },
    {
      canal: 'Cobrança',
      tipo: 'Boleto recebido',
      contraparte: 'Oficina Vale de Cedro',
      valor: 2855,
    },
    {
      canal: 'Convênio',
      tipo: 'Conta de serviço paga',
      contraparte: 'Águas de Vila Aurora',
      valor: -312.4,
    },
    {
      canal: 'Tarifa',
      tipo: 'Mensalidade da conta',
      contraparte: 'Serviços bancários',
      valor: -42,
    },
    { canal: 'TEF', tipo: 'TEF recebida', contraparte: 'Armazém Colina Branca', valor: 1320 },
    { canal: 'TED', tipo: 'TED enviada', contraparte: 'Estúdio Pedra de Luz', valor: -749 },
  ] satisfies Omit<Lancamento, 'id' | 'data' | 'status'>[]
  const anteriores = Array.from({ length: 40 }, (_, i): Lancamento => {
    const exemplo = exemplos[i % exemplos.length]
    return {
      ...exemplo,
      id: `historico-${i + 1}`,
      data: data(2 + Math.floor((i * 57) / 39), 10 + (i % 7), i),
      valor: Math.round(exemplo.valor * (conta.saldo / 248_930.15) * (1 + i / 20) * 100) / 100,
      status: 'efetivado',
    }
  })
  return [...iniciais, ...anteriores]
}

const pixInicial = (id: string) => /^t(?:[1-9]|1\d|2[0-4])$/.test(id)

function movimentosPix(pix: PixDados | null): Lancamento[] {
  if (!pix) return []
  const efetivados = pix.transacoes.map<Lancamento>((t) => ({
    id: t.id,
    data: t.data,
    canal: 'Pix',
    tipo: t.tipo === 'devolucao' ? 'Devolução Pix' : `Pix ${t.direcao}`,
    contraparte: t.contraparte,
    valor: t.direcao === 'enviado' ? -t.valor : t.valor,
    status: 'efetivado',
    origem: { modulo: 'pix', id: t.id },
  }))
  const agendados = pix.agendamentos
    .filter((a) => a.status === 'ativo')
    .map<Lancamento>((a) => ({
      id: a.id,
      data: a.data,
      canal: 'Pix',
      tipo: 'Pix agendado',
      contraparte: a.contatoNome,
      valor: -a.valor,
      status: 'futuro',
      origem: { modulo: 'pix', id: a.id },
    }))
  return [...efetivados, ...agendados]
}

function consolidar(
  iniciais: Lancamento[],
  pix: PixDados | null,
  registrados: Lancamento[] | null,
) {
  const porId = new Map<string, Lancamento>()
  for (const lancamento of [...iniciais, ...movimentosPix(pix), ...(registrados ?? [])]) {
    porId.set(lancamento.id, lancamento)
  }
  const registradosIds = new Set(registrados?.map((l) => l.id))
  return [...porId.values()].sort(
    (a, b) =>
      b.data.localeCompare(a.data) ||
      Number(registradosIds.has(b.id)) - Number(registradosIds.has(a.id)),
  )
}

export function lerLancamentos(conta: ContaId): Lancamento[] {
  const account = findAccount(conta)
  if (!account) return []
  return consolidar(historico(account), readPix(account.id), registros.ler(account.id))
}

export function useLancamentos(conta: ContaId): Lancamento[] {
  const registrados = registros.useDados(conta)
  const pix = usePixDados(conta)
  const iniciais = useMemo(() => {
    const account = findAccount(conta)
    return account ? historico(account) : []
  }, [conta])
  return useMemo(() => consolidar(iniciais, pix, registrados), [iniciais, pix, registrados])
}

function calcularSaldo(conta: ContaId, pix: PixDados | null, registrados: Lancamento[] | null) {
  let centavos = Math.round((findAccount(conta)?.saldo ?? 0) * 100)
  const adicionais = new Map<string, Lancamento>()
  for (const mov of movimentosPix(pix)) {
    // Os Pix iniciais da versão 1 já compõem o saldo de abertura.
    if (!pixInicial(mov.id)) adicionais.set(mov.id, mov)
  }
  for (const mov of registrados ?? []) adicionais.set(mov.id, mov)
  for (const mov of adicionais.values()) {
    if (mov.status === 'efetivado') centavos += Math.round(mov.valor * 100)
  }
  return centavos / 100
}

export function saldoAtual(conta: ContaId) {
  return calcularSaldo(conta, conta ? readPix(conta) : null, registros.ler(conta))
}

export function useSaldoAtual(conta: ContaId) {
  const pix = usePixDados(conta)
  const registrados = registros.useDados(conta)
  return useMemo(() => calcularSaldo(conta, pix, registrados), [conta, pix, registrados])
}
