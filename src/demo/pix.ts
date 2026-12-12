import { useMemo, useSyncExternalStore } from 'react'
import { buildBrCode } from '@/features/pix/lib/brcode'
import { normalizeChave, type ChaveTipo } from '@/features/pix/lib/chave'
import { findAccount, type DemoAccount } from './usuarios'
import { lerAprovacoes, useAprovacoes } from './aprovacoes'
import { dadosDaConta } from './conta'

/**
 * Dados fictícios do Pix de cada conta (E6). Uma fonte só para as 6 telas do Pix:
 * a tela inicial lê; Pagar, Cobrar, Minhas chaves e Agendado gravam pelas ações abaixo.
 * Fica no navegador (localStorage "ib:pix:<conta>", com versão), então o que a pessoa faz
 * numa tela aparece nas outras e continua lá ao voltar. Nomes e documentos são inventados.
 * Contrato para os agentes: gestao-projeto/produto/pix-contrato.md
 */

export type { ChaveTipo }

export interface PixChave {
  id: string
  tipo: ChaveTipo
  /** Como a pessoa lê (com máscara no CPF, CNPJ e celular). */
  valor: string
  criadaEm: string
  /** "portabilidade": pedido para trazer a chave de outro banco, aguardando o outro banco. */
  status: 'ativa' | 'portabilidade'
}

export interface PixContato {
  id: string
  nome: string
  /** CPF ou CNPJ já mascarado para mostrar. */
  documento: string
  chave: { tipo: ChaveTipo; valor: string } | null
  /** Para quem não tem chave: envio por agência e conta. */
  bancario: PixDadosBancarios | null
  /** Quantos Pix já foram enviados para este contato (ordena os "Contatos recorrentes"). */
  envios: number
}

export type PixDirecao = 'enviado' | 'recebido'

export interface PixTransacao {
  id: string
  direcao: PixDirecao
  contraparte: string
  valor: number
  /** Data e hora em ISO. */
  data: string
  descricao?: string
  tipo?: 'devolucao'
  devolucaoDe?: string
  /** Identificador do Pix no Banco Central (fictício), mostrado no comprovante. */
  endToEndId: string
  status: 'concluido' | 'devolvido'
}

export type PixRecorrencia = 'unica' | 'semanal' | 'mensal'

export type PixTipoConta = 'corrente' | 'poupanca' | 'pagamento'

/** Dados bancários de quem recebe, para Pix sem chave (agência e conta). */
export interface PixDadosBancarios {
  /** Código do banco (3 dígitos), ex.: "001". */
  banco: string
  agencia: string
  conta: string
  /** Opcional nos contatos antigos; Pagar sempre preenche. */
  tipo?: PixTipoConta
}

export interface PixAgendamento {
  id: string
  contatoNome: string
  chave: { tipo: ChaveTipo; valor: string } | null
  /** Pix por agência e conta (sem chave): para onde vai o envio. */
  bancario?: PixDadosBancarios | null
  /** CPF ou CNPJ de quem recebe, mascarado, quando conhecido. */
  documento?: string
  valor: number
  /** Próxima data de envio, aaaa-mm-dd. */
  data: string
  recorrencia: PixRecorrencia
  /** Última data da recorrência (aaaa-mm-dd); vazio é até cancelar. */
  ate?: string
  descricao?: string
  status: 'ativo' | 'cancelado'
}

export interface PixCobranca {
  id: string
  /** null: QR Code sem valor definido (quem paga digita). */
  valor: number | null
  descricao?: string
  txid: string
  /** BR Code, o "copia e cola". */
  payload: string
  criadaEm: string
  status: 'aberta' | 'paga' | 'expirada'
}

export type PixPeriodo = '1D' | '1S' | '1M' | '3M' | '6M' | '1A'

export interface PixFluxoPonto {
  rotulo: string
  entradas: number
  saidas: number
}

export interface PixLimiteLado {
  total: number
  disponivel: number
}

export interface PixDados {
  chaves: PixChave[]
  contatos: PixContato[]
  transacoes: PixTransacao[]
  agendamentos: PixAgendamento[]
  cobrancas: PixCobranca[]
  limites: {
    periodo: string
    faixa: string
    pj: PixLimiteLado
    pf: PixLimiteLado
  }
  /** Pendências da conta na fila compartilhada de Aprovações. */
  aprovacoesPendentes: number
}

/* ---------------- dados iniciais ---------------- */

const round = (v: number) => Math.round(v * 100) / 100

function isoDaysFrom(base: Date, days: number, hour = 10) {
  const d = new Date(base)
  d.setDate(d.getDate() + days)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

const dateOnly = (iso: string) => iso.slice(0, 10)

let seq = 0
/** Id curto e único na sessão; com crypto quando existe. */
export function pixId(prefix: string) {
  seq += 1
  const rnd =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${prefix}-${rnd}${seq}`
}

/** E2E fictício no formato do BC: E + ISPB(8) + data/hora + 11 letras/números. */
export function endToEndId(date = new Date()) {
  const stamp = date.toISOString().replace(/\D/g, '').slice(0, 12)
  const tail = Math.random().toString(36).slice(2, 13).toUpperCase().padEnd(11, '0')
  return `E00000000${stamp}${tail}`
}

const CONTATOS: Omit<PixContato, 'envios'>[] = [
  {
    id: 'c1',
    nome: 'Café do Vale Indústria e Comércio Ltda.',
    documento: '98.765.432/0001-98',
    chave: { tipo: 'cnpj', valor: '98.765.432/0001-98' },
    bancario: null,
  },
  {
    id: 'c2',
    nome: 'Bella Vista Tecnologia',
    documento: '12.345.678/0001-95',
    chave: { tipo: 'email', valor: 'financeiro@bellavista.exemplo.com.br' },
    bancario: null,
  },
  {
    id: 'c3',
    nome: 'Sabor Natural Alimentos',
    documento: '23.456.789/0001-03',
    chave: { tipo: 'celular', valor: '(41) 93456-7890' },
    bancario: null,
  },
  {
    id: 'c4',
    nome: 'Clínica Vida Plena',
    documento: '43.210.987/0001-30',
    chave: { tipo: 'cnpj', valor: '43.210.987/0001-30' },
    bancario: null,
  },
  {
    id: 'c5',
    nome: 'UrbanTech Soluções',
    documento: '32.109.876/0001-07',
    chave: { tipo: 'cnpj', valor: '32.109.876/0001-07' },
    bancario: null,
  },
  {
    id: 'c6',
    nome: 'Mundo Verde Alimentos',
    documento: '21.098.765/0001-50',
    chave: { tipo: 'aleatoria', valor: '7d9f3c2a-41b8-4e0f-9a6d-2c5e8b1f0a37' },
    bancario: null,
  },
  {
    id: 'c7',
    nome: 'Lucas Santos Silva',
    documento: '***.798.535-**',
    chave: { tipo: 'cpf', valor: '345.798.535-07' },
    bancario: null,
  },
  {
    id: 'c8',
    nome: 'Novo Horizonte Transportes',
    documento: '54.321.098/0001-80',
    chave: null,
    bancario: { banco: '001', agencia: '6724', conta: '08762-2' },
  },
  {
    id: 'c9',
    nome: 'Larissa Almeida Oliveira',
    documento: '***.112.334-**',
    chave: { tipo: 'celular', valor: '(11) 97877-6085' },
    bancario: null,
  },
  {
    id: 'c10',
    nome: 'Vida Nova Serviços de Saúde Ltda.',
    documento: '65.432.109/0001-04',
    chave: { tipo: 'email', valor: 'contato@vidanova.exemplo.com.br' },
    bancario: null,
  },
  {
    id: 'c11',
    nome: 'Papelaria Ponto Certo',
    documento: '76.543.210/0001-49',
    chave: { tipo: 'cnpj', valor: '76.543.210/0001-49' },
    bancario: null,
  },
  {
    id: 'c12',
    nome: 'Rafael Moreira Costa',
    documento: '***.443.221-**',
    chave: { tipo: 'email', valor: 'rafael.costa@exemplo.com.br' },
    bancario: null,
  },
]
const ENVIOS = [38, 31, 27, 22, 19, 16, 14, 11, 9, 7, 3, 1]

/** Escala da conta: as empresas maiores movimentam mais, com os mesmos formatos. */
const scale = (account: DemoAccount) => account.saldo / 248_930.15

/** Cidade fictícia de quem recebe, para o BR Code. */
export const PIX_CIDADE = 'Sao Paulo'

export function seedPix(account: DemoAccount, now = new Date()): PixDados {
  const k = scale(account)
  const m = (v: number) => round(v * k)
  const contatos = CONTATOS.map((c, i) => ({ ...c, envios: ENVIOS[i] }))

  const transacoes: PixTransacao[] = []
  const nomes = contatos.map((c) => c.nome)
  const valores = [1_250, 3_480.5, 860, 12_400, 2_190.9, 540, 7_800, 4_320, 980.75, 15_600]
  for (let i = 0; i < 24; i++) {
    const recebido = i % 3 !== 1
    transacoes.push({
      id: `t${i + 1}`,
      direcao: recebido ? 'recebido' : 'enviado',
      contraparte: nomes[(i * 5) % nomes.length],
      valor: m(valores[i % valores.length]),
      data: isoDaysFrom(now, -Math.floor(i * 1.4), i === 0 ? 0 : 9 + (i % 8)),
      endToEndId: `E0000000020261201${String(1000 + i)}PIXDEMO${i % 10}`,
      status: 'concluido',
    })
  }

  const chaves: PixChave[] = [
    {
      id: 'k1',
      tipo: 'cnpj',
      valor: account.cnpj,
      criadaEm: isoDaysFrom(now, -420),
      status: 'ativa',
    },
    {
      id: 'k2',
      tipo: 'email',
      valor: `pix@${account.id}.exemplo.com.br`,
      criadaEm: isoDaysFrom(now, -300),
      status: 'ativa',
    },
    {
      id: 'k3',
      tipo: 'celular',
      valor: '(11) 90000-0000',
      criadaEm: isoDaysFrom(now, -90),
      status: 'ativa',
    },
  ]

  const agendamentos: PixAgendamento[] = [
    {
      id: 'a1',
      contatoNome: contatos[3].nome,
      chave: contatos[3].chave,
      valor: m(4_500),
      data: dateOnly(isoDaysFrom(now, 3)),
      recorrencia: 'mensal',
      descricao: 'Aluguel da sala',
      status: 'ativo',
    },
    {
      id: 'a2',
      contatoNome: contatos[1].nome,
      chave: contatos[1].chave,
      valor: m(1_890),
      data: dateOnly(isoDaysFrom(now, 5)),
      recorrencia: 'mensal',
      descricao: 'Licenças de software',
      status: 'ativo',
    },
    {
      id: 'a3',
      contatoNome: contatos[0].nome,
      chave: contatos[0].chave,
      valor: m(12_300),
      data: dateOnly(isoDaysFrom(now, 9)),
      recorrencia: 'unica',
      descricao: 'Pedido 4471',
      status: 'ativo',
    },
    {
      id: 'a4',
      contatoNome: contatos[8].nome,
      chave: contatos[8].chave,
      valor: m(650),
      data: dateOnly(isoDaysFrom(now, 2)),
      recorrencia: 'semanal',
      status: 'ativo',
    },
  ]

  const cobrancas: PixCobranca[] = [
    {
      id: 'q1',
      valor: m(12_000),
      descricao: 'Pedido 1201',
      txid: 'COB1201',
      criadaEm: isoDaysFrom(now, -2),
      status: 'aberta',
      payload: '',
    },
    {
      id: 'q2',
      valor: null,
      txid: '***',
      criadaEm: isoDaysFrom(now, -30),
      status: 'aberta',
      payload: '',
    },
    {
      id: 'q3',
      valor: m(3_900),
      descricao: 'Mensalidade',
      txid: 'COB1188',
      criadaEm: isoDaysFrom(now, -12),
      status: 'paga',
      payload: '',
    },
  ].map((c) => ({
    ...c,
    payload: buildBrCode({
      chave: normalizeChave('cnpj', account.cnpj),
      nome: account.razaoSocial,
      cidade: PIX_CIDADE,
      valor: c.valor,
      txid: c.txid,
      descricao: c.descricao,
    }),
  })) as PixCobranca[]

  return {
    chaves,
    contatos,
    transacoes,
    agendamentos,
    cobrancas,
    limites: {
      periodo: 'Horário diurno',
      faixa: '6h às 18h59',
      pj: { total: m(50_000), disponivel: m(28_171) },
      pf: { total: m(20_000), disponivel: m(15_000) },
    },
    aprovacoesPendentes: lerAprovacoes(account.id).filter((p) => p.status === 'pendente').length,
  }
}

/* ---------------- loja (localStorage) ---------------- */

const VERSION = 1
const key = (accountId: string) => `ib:pix:${accountId}`
const listeners = new Set<() => void>()
const cache = new Map<string, { raw: string | null; value: PixDados }>()

function isPixDados(v: unknown): v is PixDados {
  if (!v || typeof v !== 'object') return false
  const d = v as Record<string, unknown>
  const lim = d.limites as Record<string, { total?: unknown; disponivel?: unknown }> | null
  const lado = (l: { total?: unknown; disponivel?: unknown } | undefined) =>
    typeof l?.total === 'number' && typeof l?.disponivel === 'number'
  if (!lim || typeof lim !== 'object' || !lado(lim.pj) || !lado(lim.pf)) return false
  if (typeof d.aprovacoesPendentes !== 'number') return false
  return ['chaves', 'contatos', 'transacoes', 'agendamentos', 'cobrancas'].every((k) =>
    Array.isArray(d[k]),
  )
}

/** Dados do Pix da conta. Dado inválido ou de versão antiga volta ao inicial, sem erro. */
export function readPix(accountId: string): PixDados | null {
  const account = findAccount(accountId)
  if (!account) return null
  const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(key(accountId))
  const hit = cache.get(accountId)
  if (hit && hit.raw === raw) return hit.value
  let value: PixDados | null = null
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { v?: number; data?: unknown }
      if (parsed.v === VERSION && isPixDados(parsed.data)) value = parsed.data
    } catch {
      value = null
    }
  }
  value ??= seedPix(account)
  cache.set(accountId, { raw, value })
  return value
}

function write(accountId: string, next: PixDados) {
  const raw = JSON.stringify({ v: VERSION, data: next })
  try {
    localStorage.setItem(key(accountId), raw)
  } catch {
    // Sem espaço ou navegação privada: segue só na memória.
  }
  cache.set(accountId, { raw: localStorage.getItem(key(accountId)), value: next })
  listeners.forEach((fn) => fn())
}

function update(accountId: string, fn: (d: PixDados) => PixDados) {
  const current = readPix(accountId)
  if (current) write(accountId, fn(current))
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  const onStorage = (e: StorageEvent) => e.key?.startsWith('ib:pix:') && fn()
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(fn)
    window.removeEventListener('storage', onStorage)
  }
}

/** Dados do Pix da conta, atualizando a tela quando qualquer tela do Pix grava. */
export function usePixDados(accountId: string | null | undefined): PixDados | null {
  const dados = useSyncExternalStore(
    subscribe,
    () => (accountId ? readPix(accountId) : null),
    () => null,
  )
  const aprovacoes = useAprovacoes(accountId)
  return useMemo(
    () =>
      dados && {
        ...dados,
        aprovacoesPendentes: aprovacoes.filter((p) => p.status === 'pendente').length,
      },
    [dados, aprovacoes],
  )
}

/** Volta o Pix da conta aos dados iniciais. */
export function resetPix(accountId: string) {
  localStorage.removeItem(key(accountId))
  cache.delete(accountId)
  listeners.forEach((fn) => fn())
}

/* ---------------- ações (cada feature usa as suas) ---------------- */

/** Minhas chaves: cadastra uma chave. Devolve a chave criada. */
export function addChave(
  accountId: string,
  input: { tipo: ChaveTipo; valor: string; portabilidade?: boolean },
): PixChave {
  const chave: PixChave = {
    id: pixId('k'),
    tipo: input.tipo,
    valor: input.valor,
    criadaEm: new Date().toISOString(),
    status: input.portabilidade ? 'portabilidade' : 'ativa',
  }
  update(accountId, (d) => ({ ...d, chaves: [...d.chaves, chave] }))
  return chave
}

/** Minhas chaves: exclui uma chave. */
export function removeChave(accountId: string, chaveId: string) {
  update(accountId, (d) => ({ ...d, chaves: d.chaves.filter((c) => c.id !== chaveId) }))
}

/** Pagar e Ler QR Code: registra um Pix enviado agora. Devolve a transação (comprovante). */
export function registrarEnvio(
  accountId: string,
  input: { contraparte: string; valor: number; descricao?: string; contatoId?: string },
): PixTransacao {
  const now = new Date()
  const t: PixTransacao = {
    id: pixId('t'),
    direcao: 'enviado',
    contraparte: input.contraparte,
    valor: round(input.valor),
    data: now.toISOString(),
    descricao: input.descricao,
    endToEndId: endToEndId(now),
    status: 'concluido',
  }
  update(accountId, (d) => ({
    ...d,
    transacoes: [t, ...d.transacoes],
    contatos: d.contatos.map((c) =>
      c.id === input.contatoId ? { ...c, envios: c.envios + 1 } : c,
    ),
    limites: {
      ...d.limites,
      pj: {
        ...d.limites.pj,
        disponivel: Math.max(0, round(d.limites.pj.disponivel - input.valor)),
      },
    },
  }))
  return t
}

function pixRecebido(accountId: string, transacaoId: string, dados: PixDados) {
  const transacao = dados.transacoes.find((t) => t.id === transacaoId)
  if (transacao) return transacao.direcao === 'recebido' ? transacao : null

  // Os movimentos do painel anteriores ao extrato do Pix mantêm seus IDs de comprovante.
  const conta = findAccount(accountId)
  const anterior = conta && dadosDaConta(conta).movimentos.find((m) => m.id === transacaoId)
  return anterior?.canal === 'Pix' && anterior.tipo.startsWith('Pix recebido') ? anterior : null
}

function centavosDisponiveis(dados: PixDados, recebido: { id: string; valor: number }) {
  const devolvido = dados.transacoes.reduce(
    (total, t) => (t.devolucaoDe === recebido.id ? total + Math.round(t.valor * 100) : total),
    0,
  )
  return Math.max(0, Math.round(recebido.valor * 100) - devolvido)
}

export function valorDisponivelDevolucao(accountId: string, transacaoId: string): number {
  const dados = readPix(accountId)
  const recebido = dados && pixRecebido(accountId, transacaoId, dados)
  if (!recebido || ('status' in recebido && recebido.status === 'devolvido')) return 0
  return centavosDisponiveis(dados, recebido) / 100
}

/** Devolve o Pix emitido, ou null se a operação não couber no valor restante. */
export function registrarDevolucao(
  accountId: string,
  transacaoId: string,
  valor: number,
  motivo: string,
): PixTransacao | null {
  const dados = readPix(accountId)
  const recebido = dados && pixRecebido(accountId, transacaoId, dados)
  const centavos = Math.round(valor * 100)
  const descricao = motivo.trim()
  if (!recebido || !Number.isSafeInteger(centavos) || centavos <= 0 || !descricao) return null
  if ('status' in recebido && recebido.status === 'devolvido') return null
  const disponivel = centavosDisponiveis(dados, recebido)
  if (centavos > disponivel) return null

  const agora = new Date()
  const devolucao: PixTransacao = {
    id: pixId('t'),
    direcao: 'enviado',
    tipo: 'devolucao',
    devolucaoDe: recebido.id,
    contraparte: recebido.contraparte,
    valor: centavos / 100,
    data: agora.toISOString(),
    descricao,
    endToEndId: endToEndId(agora),
    status: 'concluido',
  }
  write(accountId, {
    ...dados,
    transacoes: [
      devolucao,
      ...dados.transacoes.map<PixTransacao>((t) =>
        t.id === recebido.id && centavos === disponivel ? { ...t, status: 'devolvido' } : t,
      ),
    ],
  })
  return devolucao
}

/** Pix agendado (e Pagar com data futura): agenda um envio, único ou recorrente. */
export function agendarPix(
  accountId: string,
  input: Omit<PixAgendamento, 'id' | 'status'>,
): PixAgendamento {
  const a: PixAgendamento = { ...input, id: pixId('a'), valor: round(input.valor), status: 'ativo' }
  update(accountId, (d) => ({ ...d, agendamentos: [...d.agendamentos, a] }))
  return a
}

/**
 * Pix agendado: muda um agendamento ativo (valor, data, recorrência, data final, descrição),
 * por exemplo ao editar ou pular um envio (pular = avançar `data`). Não muda id nem status;
 * para cancelar, use cancelarAgendamento. Devolve o agendamento atualizado, ou null.
 */
export function atualizarAgendamento(
  accountId: string,
  agendamentoId: string,
  changes: Partial<Omit<PixAgendamento, 'id' | 'status'>>,
): PixAgendamento | null {
  let updated: PixAgendamento | null = null
  update(accountId, (d) => ({
    ...d,
    agendamentos: d.agendamentos.map((a) => {
      if (a.id !== agendamentoId || a.status !== 'ativo') return a
      updated = {
        ...a,
        ...changes,
        id: a.id,
        status: a.status,
        valor: changes.valor === undefined ? a.valor : round(changes.valor),
      }
      return updated
    }),
  }))
  return updated
}

/** Pix agendado: cancela um agendamento (ou a recorrência inteira). */
export function cancelarAgendamento(accountId: string, agendamentoId: string) {
  update(accountId, (d) => ({
    ...d,
    agendamentos: d.agendamentos.map((a) =>
      a.id === agendamentoId ? { ...a, status: 'cancelado' } : a,
    ),
  }))
}

/** Cobrar com QR Code: cria a cobrança com o BR Code da chave escolhida. */
export function criarCobranca(
  accountId: string,
  input: { chave: PixChave; valor: number | null; descricao?: string; txid?: string },
): PixCobranca | null {
  const account = findAccount(accountId)
  if (!account) return null
  // Mesma limpeza do BR Code, para o txid guardado ser igual ao que vai no código.
  const txid =
    (input.txid ?? `COB${Date.now().toString(36).toUpperCase()}`)
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(0, 25) || '***'
  const c: PixCobranca = {
    id: pixId('q'),
    valor: input.valor,
    descricao: input.descricao,
    txid,
    payload: buildBrCode({
      chave: normalizeChave(input.chave.tipo, input.chave.valor),
      nome: account.razaoSocial,
      cidade: PIX_CIDADE,
      valor: input.valor,
      txid,
      descricao: input.descricao,
    }),
    criadaEm: new Date().toISOString(),
    status: 'aberta',
  }
  update(accountId, (d) => ({ ...d, cobrancas: [c, ...d.cobrancas] }))
  return c
}

/* ---------------- consultas para a tela inicial ---------------- */

/** Contatos para quem mais se enviou Pix, do mais frequente ao menos (padrão: 10). */
export const contatosRecorrentes = (d: PixDados, n = 10) =>
  [...d.contatos].sort((a, b) => b.envios - a.envios).slice(0, n)

/** Agendamentos ativos, do mais próximo ao mais distante. */
export const proximosAgendamentos = (d: PixDados) =>
  d.agendamentos.filter((a) => a.status === 'ativo').sort((a, b) => a.data.localeCompare(b.data))

const PERIOD_DAYS: Record<PixPeriodo, number> = {
  '1D': 1,
  '1S': 7,
  '1M': 30,
  '3M': 90,
  '6M': 180,
  '1A': 365,
}

/** Resumo do período: quantidade e soma de Pix recebidos, enviados e agendados. */
export function resumoPix(d: PixDados, periodo: PixPeriodo, now = new Date()) {
  const from = new Date(now)
  from.setDate(from.getDate() - PERIOD_DAYS[periodo])
  const noPeriodo = d.transacoes.filter((t) => new Date(t.data) >= from && t.status === 'concluido')
  const soma = (list: { valor: number }[]) => round(list.reduce((s, t) => s + t.valor, 0))
  const recebidos = noPeriodo.filter((t) => t.direcao === 'recebido')
  const enviados = noPeriodo.filter((t) => t.direcao === 'enviado')
  const agendados = proximosAgendamentos(d)
  return {
    recebidos: { qtd: recebidos.length, valor: soma(recebidos) },
    enviados: { qtd: enviados.length, valor: soma(enviados) },
    agendados: { qtd: agendados.length, valor: soma(agendados) },
  }
}

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

/**
 * Fluxo de caixa do Pix no período, em barras: 1D por faixa de horário, 1S por dia,
 * 1M por semana e 3M a 1A por mês. Valores fictícios, na escala da conta.
 */
export function fluxoPix(periodo: PixPeriodo, accountId: string, now = new Date()) {
  const account = findAccount(accountId)
  const k = account ? scale(account) : 1
  const wave = (i: number, base: number) => round((base + ((i * 37) % 11) * base * 0.08) * k)
  let pontos: PixFluxoPonto[]
  if (periodo === '1D') {
    pontos = ['6h', '9h', '12h', '15h', '18h', '21h'].map((r, i) => ({
      rotulo: r,
      entradas: wave(i, 4_000),
      saidas: wave(i + 3, 2_600),
    }))
  } else if (periodo === '1S') {
    pontos = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(now)
      day.setDate(day.getDate() - 6 + i)
      return { rotulo: DIAS[day.getDay()], entradas: wave(i, 14_000), saidas: wave(i + 2, 9_500) }
    })
  } else if (periodo === '1M') {
    pontos = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'].map((r, i) => ({
      rotulo: r,
      entradas: wave(i, 62_000),
      saidas: wave(i + 1, 41_000),
    }))
  } else {
    const n = periodo === '3M' ? 3 : periodo === '6M' ? 6 : 12
    pontos = Array.from({ length: n }, (_, i) => {
      const month = (now.getMonth() - n + 1 + i + 12) % 12
      return { rotulo: MESES[month], entradas: wave(i, 240_000), saidas: wave(i + 4, 170_000) }
    })
  }
  const entradas = round(pontos.reduce((s, p) => s + p.entradas, 0))
  const saidas = round(pontos.reduce((s, p) => s + p.saidas, 0))
  return { pontos, entradas, saidas, saldo: round(entradas - saidas) }
}
