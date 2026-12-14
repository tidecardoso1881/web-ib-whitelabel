import { detectChaveTipo } from './chave'

/**
 * BR Code do Pix (padrão EMV do Banco Central): o texto que vira o QR Code e o "copia e cola".
 * Só monta e lê o código; nada sai do navegador. Usado por Cobrar (gera), Ler QR Code e
 * Pagar com copia e cola (leem).
 */

export interface BrCodeInput {
  /** Chave já normalizada (ver normalizeChave). */
  chave: string
  /** Nome de quem recebe; vai sem acento e com até 25 letras. */
  nome: string
  /** Cidade de quem recebe; sem acento, até 15 letras. */
  cidade: string
  /** Sem valor, quem paga digita (QR Code estático "sem valor definido"). */
  valor?: number | null
  /** Identificador da cobrança: letras e números, até 25. Padrão "***" (sem identificador). */
  txid?: string
  /** Mensagem para quem paga, até 72 letras. */
  descricao?: string
}

export interface BrCode {
  /** Chave de quem recebe. Vazia nos QR Codes dinâmicos, que trazem só o endereço (url). */
  chave: string
  /** QR Code dinâmico: endereço da cobrança no banco de quem recebe (sem "https://"). */
  url?: string
  nome: string
  cidade: string
  valor: number | null
  txid: string
  descricao?: string
}

const GUI = 'br.gov.bcb.pix'

const plain = (text: string, max: number) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, max)

function field(id: string, value: string) {
  if (value.length > 99) throw new Error(`Campo ${id} do BR Code passa de 99 letras`)
  return `${id}${String(value.length).padStart(2, '0')}${value}`
}

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), em 4 letras hexadecimais maiúsculas. */
export function crc16(payload: string): string {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Monta o BR Code (copia e cola) a partir dos dados da cobrança. */
export function buildBrCode(input: BrCodeInput): string {
  const txid = (input.txid ?? '***').replace(/[^A-Za-z0-9*]/g, '').slice(0, 25) || '***'
  // O campo 26 inteiro cabe em 99 letras: a descrição usa só o espaço que sobra.
  const base = field('00', GUI) + field('01', input.chave)
  const room = 99 - base.length - 4
  const descricao = input.descricao && room > 0 ? plain(input.descricao, Math.min(72, room)) : ''
  const conta = base + (descricao ? field('02', descricao) : '')
  const body =
    field('00', '01') +
    field('26', conta) +
    field('52', '0000') +
    field('53', '986') +
    (input.valor && input.valor > 0 ? field('54', input.valor.toFixed(2)) : '') +
    field('58', 'BR') +
    field('59', plain(input.nome, 25) || 'RECEBEDOR') +
    field('60', plain(input.cidade, 15) || 'SAO PAULO') +
    field('62', field('05', txid)) +
    '6304'
  return body + crc16(body)
}

function readFields(text: string): Map<string, string> | null {
  const out = new Map<string, string>()
  let i = 0
  while (i < text.length) {
    const id = text.slice(i, i + 2)
    const lenTxt = text.slice(i + 2, i + 4)
    // Só dois dígitos: "-4", " 4" ou "4." fariam o laço não andar (aba travada).
    if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(lenTxt)) return null
    const len = Number(lenTxt)
    if (i + 4 + len > text.length) return null
    out.set(id, text.slice(i + 4, i + 4 + len))
    i += 4 + len
  }
  return out
}

/**
 * Lê um BR Code. Devolve null se o texto não for um Pix válido (formato, CRC ou chave).
 * Aceita espaços e quebras de linha no começo e no fim, comuns ao colar.
 */
export function parseBrCode(raw: string): BrCode | null {
  const text = raw.trim()
  if (text.length < 30 || text.length > 512 || !text.startsWith('000201')) return null
  const crcAt = text.length - 8
  if (text.slice(crcAt, crcAt + 4) !== '6304') return null
  if (crc16(text.slice(0, crcAt + 4)) !== text.slice(crcAt + 4).toUpperCase()) return null
  const top = readFields(text)
  if (!top) return null
  const conta = readFields(top.get('26') ?? '')
  if (!conta || conta.get('00')?.toLowerCase() !== GUI) return null
  if (!conta.get('01') && !conta.get('25')) return null
  // Estático: a chave precisa ser uma chave Pix de verdade (CPF, CNPJ, e-mail, celular ou aleatória).
  const chave = conta.get('01')
  if (chave && !detectChaveTipo(chave)) return null
  const valorTxt = top.get('54')
  const valor = valorTxt ? Number(valorTxt) : null
  if (valor !== null && !(valor > 0)) return null
  const extra = readFields(top.get('62') ?? '')
  return {
    chave: conta.get('01') ?? '',
    url: conta.get('25') || undefined,
    nome: top.get('59') ?? '',
    cidade: top.get('60') ?? '',
    valor,
    txid: extra?.get('05') ?? '***',
    descricao: conta.get('02') || undefined,
  }
}
