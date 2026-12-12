import { isValidCpf, maskCpf, onlyDigits } from '@/lib/cpf'
import type { PixContato } from '@/demo/pix'
import { parseBrCode, type BrCode } from '../lib/brcode'
import {
  chaveResumo,
  detectChaveTipo,
  formatChave,
  isValidCnpj,
  maskCnpj,
  maskDocumentoTerceiro,
  type ChaveTipo,
} from '../lib/chave'

/**
 * Regras da tela Pagar com Pix (H6.2). Tudo fictício: a "consulta" da chave não sai do
 * navegador; ela devolve sempre o mesmo nome para a mesma chave, como faria o diretório
 * do Banco Central (DICT).
 */

/* ---------------- quem recebe ---------------- */

export type Destino =
  | { via: 'chave'; chave: { tipo: ChaveTipo; valor: string } }
  | { via: 'conta'; banco: string; agencia: string; conta: string; tipoConta: TipoConta }
  | { via: 'codigo'; codigo: BrCode; payload: string }

export interface Destinatario {
  nome: string
  /** CPF ou CNPJ já mascarado. */
  documento: string
  instituicao: string
  destino: Destino
  /** Quando veio de um contato: soma um envio a ele. */
  contatoId?: string
}

/** Bancos fictícios da demonstração (código de 3 números + nome inventado). */
export const BANCOS = [
  { value: '001', label: '001 - Banco Aurora' },
  { value: '033', label: '033 - Banco Meridiano' },
  { value: '077', label: '077 - Banco Nimbus' },
  { value: '104', label: '104 - Banco Vale Forte' },
  { value: '237', label: '237 - Banco Estrela' },
  { value: '260', label: '260 - Conta Digital Lumen' },
  { value: '341', label: '341 - Banco Atlântico' },
  { value: '756', label: '756 - Cooperativa Raízes' },
]

export const bancoNome = (codigo: string) =>
  BANCOS.find((b) => b.value === codigo)?.label ?? `${codigo} - Banco`

export type TipoConta = 'corrente' | 'poupanca' | 'pagamento'

export const TIPOS_CONTA: { value: TipoConta; label: string }[] = [
  { value: 'corrente', label: 'Conta corrente' },
  { value: 'poupanca', label: 'Conta poupança' },
  { value: 'pagamento', label: 'Conta de pagamento' },
]

/** Pessoas e empresas inventadas que a consulta fictícia devolve para chaves desconhecidas. */
const DIRETORIO = [
  { nome: 'Horizonte Azul Comércio Ltda.', pj: true },
  { nome: 'Marcos Vinícius Prado', pj: false },
  { nome: 'Estrela do Sul Serviços', pj: true },
  { nome: 'Ana Beatriz Torres', pj: false },
  { nome: 'Ponto Firme Construções', pj: true },
  { nome: 'Juliana Ramos Pereira', pj: false },
]

/** Hash simples e estável (mesma chave, mesmo resultado). */
function hash(text: string) {
  let h = 7
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

const digitsFrom = (seed: number, n: number) => String(seed).padStart(n, '0').slice(-n)

/** Consulta fictícia da chave: devolve quem recebe, sempre igual para a mesma chave. */
export function consultarChave(
  tipo: ChaveTipo,
  valor: string,
  contatos: PixContato[] = [],
): Destinatario {
  const chave = { tipo, valor: formatChave(tipo, valor) }
  const conhecido = contatos.find(
    (c) => c.chave && c.chave.tipo === tipo && sameChave(tipo, c.chave.valor, valor),
  )
  if (conhecido) {
    return {
      nome: conhecido.nome,
      documento: maskDocumentoTerceiro(conhecido.documento),
      instituicao: instituicaoDe(conhecido.nome),
      destino: { via: 'chave', chave },
      contatoId: conhecido.id,
    }
  }
  const h = hash(`${tipo}:${chave.valor.toLowerCase()}`)
  let pessoa = DIRETORIO[h % DIRETORIO.length]
  let documento: string
  if (tipo === 'cpf') {
    pessoa = DIRETORIO.filter((p) => !p.pj)[h % 3]
    documento = maskDocumentoTerceiro(valor)
  } else if (tipo === 'cnpj') {
    pessoa = DIRETORIO.filter((p) => p.pj)[h % 3]
    documento = maskCnpj(valor)
  } else {
    documento = pessoa.pj
      ? `${digitsFrom(h, 2)}.${digitsFrom(h >>> 3, 3)}.${digitsFrom(h >>> 5, 3)}/0001-${digitsFrom(h >>> 7, 2)}`
      : `***.${digitsFrom(h, 3)}.${digitsFrom(h >>> 4, 3)}-**`
  }
  return {
    nome: pessoa.nome,
    documento,
    instituicao: instituicaoDe(chave.valor),
    destino: { via: 'chave', chave },
  }
}

function sameChave(tipo: ChaveTipo, a: string, b: string) {
  if (tipo === 'email' || tipo === 'aleatoria')
    return a.trim().toLowerCase() === b.trim().toLowerCase()
  // Celular: compara sem o +55. CPF e CNPJ: todos os dígitos.
  const [da, db] = [onlyDigits(a), onlyDigits(b)]
  if (tipo === 'celular') return da.slice(-11) === db.slice(-11) && da.length >= 10
  return da.length > 0 && da === db
}

const instituicaoDe = (seed: string) => BANCOS[hash(seed) % BANCOS.length].label

/** Lê a chave digitada: tipo reconhecido e quem recebe, ou null se a chave não é válida. */
export function lerChave(texto: string, contatos: PixContato[]) {
  const tipo = detectChaveTipo(texto)
  if (!tipo) return null
  return consultarChave(tipo, texto, contatos)
}

/**
 * Confere o formato EMV (id de 2 números + tamanho de 2 números + valor) antes de ler o código,
 * no topo e nos blocos 26 (conta) e 62 (identificador). Um tamanho que não é de 2 números
 * (ex.: "-4") é recusado aqui, antes de chegar ao leitor da base.
 */
function estruturaValida(payload: string): boolean {
  if (payload.length > 512) return false
  const campos = (t: string): Map<string, string> | null => {
    const out = new Map<string, string>()
    let i = 0
    while (i < t.length) {
      const cab = t.slice(i, i + 4)
      if (!/^\d{4}$/.test(cab)) return null
      const len = Number(cab.slice(2))
      if (i + 4 + len > t.length) return null
      out.set(cab.slice(0, 2), t.slice(i + 4, i + 4 + len))
      i += 4 + len
    }
    return out
  }
  const topo = campos(payload)
  if (!topo) return false
  return ['26', '62'].every((id) => !topo.has(id) || campos(topo.get(id) ?? '') !== null)
}

/** Lê o copia e cola: quem recebe, a cidade e o valor do código, ou null se é inválido. */
export function lerCodigo(texto: string): Destinatario | null {
  const payload = texto.trim()
  if (!estruturaValida(payload)) return null
  const codigo = parseBrCode(payload)
  if (!codigo) return null
  const tipo = codigo.chave ? detectChaveTipo(codigo.chave) : null
  return {
    nome: codigo.nome,
    documento:
      tipo === 'cpf'
        ? maskDocumentoTerceiro(codigo.chave)
        : tipo === 'cnpj'
          ? maskCnpj(codigo.chave)
          : '',
    instituicao: instituicaoDe(codigo.chave || codigo.url || codigo.nome),
    destino: { via: 'codigo', codigo, payload },
  }
}

/** Contato da agenda como destinatário: pela chave, ou por agência e conta. */
export function destinatarioDoContato(c: PixContato): Destinatario | null {
  if (c.chave) {
    return { ...consultarChave(c.chave.tipo, c.chave.valor, [c]), contatoId: c.id }
  }
  if (c.bancario) {
    return {
      nome: c.nome,
      documento: maskDocumentoTerceiro(c.documento),
      instituicao: bancoNome(c.bancario.banco),
      destino: {
        via: 'conta',
        banco: c.bancario.banco,
        agencia: c.bancario.agencia,
        conta: c.bancario.conta,
        tipoConta: c.bancario.tipo ?? 'corrente',
      },
      contatoId: c.id,
    }
  }
  return null
}

/* ---------------- agência e conta ---------------- */

export interface ContaForm {
  banco: string
  agencia: string
  conta: string
  tipoConta: TipoConta | ''
  nome: string
  documento: string
}

export const contaVazia: ContaForm = {
  banco: '',
  agencia: '',
  conta: '',
  tipoConta: 'corrente',
  nome: '',
  documento: '',
}

export const maskAgencia = (t: string) => onlyDigits(t).slice(0, 4)

/** Conta com dígito: "12345-6" (o dígito pode ser X). */
export function maskConta(t: string) {
  // O X só vale como dígito (último caractere); no meio do número ele é descartado.
  const raw = t.replace(/[^\dXx]/g, '').toUpperCase()
  const clean = (raw.slice(0, -1).replace(/X/g, '') + raw.slice(-1)).slice(0, 13)
  return clean.length > 1 ? `${clean.slice(0, -1)}-${clean.slice(-1)}` : clean
}

export const maskDocumento = (t: string) => {
  const d = onlyDigits(t)
  return d.length <= 11 ? maskCpf(d) : maskCnpj(d)
}

export const isValidDocumento = (t: string) => isValidCpf(t) || isValidCnpj(t)

/** Erros por campo; objeto vazio quando está tudo certo. */
export function validarConta(
  f: ContaForm,
  { documentoDoContato = false }: { documentoDoContato?: boolean } = {},
): Partial<Record<keyof ContaForm, string>> {
  const e: Partial<Record<keyof ContaForm, string>> = {}
  if (!f.banco) e.banco = 'Escolha o banco.'
  if (onlyDigits(f.agencia).length !== 4) e.agencia = 'Informe a agência com 4 números.'
  if (!/^\d{1,12}-[\dX]$/.test(f.conta)) e.conta = 'Informe a conta com o dígito.'
  if (!f.tipoConta) e.tipoConta = 'Escolha o tipo de conta.'
  if (f.nome.trim().length < 3) e.nome = 'Informe o nome ou a razão social.'
  if (!f.documento) e.documento = 'Informe o CPF ou CNPJ.'
  else if (!documentoDoContato && !isValidDocumento(f.documento))
    e.documento = 'CPF ou CNPJ inválido.'
  return e
}

export function destinatarioDaConta(f: ContaForm): Destinatario {
  return {
    nome: f.nome.trim(),
    documento: maskDocumentoTerceiro(f.documento),
    instituicao: bancoNome(f.banco),
    destino: {
      via: 'conta',
      banco: f.banco,
      agencia: f.agencia,
      conta: f.conta,
      tipoConta: (f.tipoConta || 'corrente') as TipoConta,
    },
  }
}

/* ---------------- valor e data ---------------- */

const brl = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Valor digitado como nos apps de banco: os números entram pelos centavos ("1234" → "12,34"). */
export function maskValor(t: string) {
  const d = onlyDigits(t).replace(/^0+/, '').slice(0, 11)
  if (!d) return ''
  return brl.format(Number(d) / 100)
}

export const parseValor = (t: string) => Number(onlyDigits(t) || '0') / 100

export const MENSAGEM_MAX = 140

/** Motivo de recusa do valor, ou undefined quando pode seguir. */
export function validarValor(
  valor: number,
  { saldo, limite, agora }: { saldo: number; limite: number; agora: boolean },
) {
  if (!(valor > 0)) return 'Digite um valor maior que zero.'
  if (valor > saldo) return 'Valor acima do saldo disponível.'
  // O limite Pix vale para o envio de agora; o agendado usa o limite do dia em que sair.
  if (agora && valor > limite) return 'Valor acima do limite Pix disponível agora.'
  return undefined
}

/** Amanhã, à meia-noite: a primeira data que pode ser agendada. */
export function amanha(hoje = new Date()) {
  const d = new Date(hoje)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 1)
  return d
}

export function validarData(data: Date | undefined, hoje = new Date()) {
  if (!data) return 'Escolha a data do envio.'
  if (data < amanha(hoje)) return 'Escolha uma data a partir de amanhã.'
  return undefined
}

/** Data final da recorrência: opcional; quando existe, não pode vir antes do primeiro envio. */
export function validarAte(ate: Date | undefined, inicio: Date | undefined) {
  if (!ate) return undefined
  if (inicio && ate < inicio) return 'A data final não pode ser antes do primeiro envio.'
  return undefined
}

export const RECORRENCIA_LABEL = {
  unica: 'Uma vez',
  semanal: 'Toda semana',
  mensal: 'Todo mês',
} as const

/** aaaa-mm-dd na data local (o formato do agendamento). */
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/* ---------------- textos do comprovante ---------------- */

export const TIPO_CONTA_LABEL: Record<TipoConta, string> = {
  corrente: 'Conta corrente',
  poupanca: 'Conta poupança',
  pagamento: 'Conta de pagamento',
}

export const dataHora = (iso: string | Date) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

export const dataCurta = (d: Date) => d.toLocaleDateString('pt-BR')

/** Linhas de detalhe de quem recebe (usadas na prévia, na revisão e no comprovante). */
export function linhasDoDestino(d: Destinatario): { label: string; value: string }[] {
  const linhas: { label: string; value: string }[] = [{ label: 'Para', value: d.nome }]
  if (d.documento) linhas.push({ label: 'CPF/CNPJ', value: d.documento })
  const dest = d.destino
  if (dest.via === 'chave') {
    linhas.push({ label: 'Chave Pix', value: chaveResumo(dest.chave.tipo, dest.chave.valor) })
  } else if (dest.via === 'conta') {
    linhas.push(
      { label: 'Banco', value: bancoNome(dest.banco) },
      { label: 'Agência e conta', value: `${dest.agencia} / ${dest.conta}` },
      { label: 'Tipo de conta', value: TIPO_CONTA_LABEL[dest.tipoConta] },
    )
  } else {
    const { codigo } = dest
    const tipo = codigo.chave ? detectChaveTipo(codigo.chave) : null
    if (tipo)
      linhas.push({ label: 'Chave Pix', value: chaveResumo(tipo, formatChave(tipo, codigo.chave)) })
    else if (codigo.url) linhas.push({ label: 'Cobrança', value: 'QR Code dinâmico' })
    linhas.push({ label: 'Cidade', value: codigo.cidade })
    if (codigo.txid && codigo.txid !== '***')
      linhas.push({ label: 'Nº de controle', value: codigo.txid })
    if (codigo.descricao) linhas.push({ label: 'Descrição do código', value: codigo.descricao })
  }
  if (dest.via !== 'conta') linhas.push({ label: 'Instituição', value: d.instituicao })
  return linhas
}
