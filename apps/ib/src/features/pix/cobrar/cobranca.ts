import { format } from 'date-fns'
import QRCode from 'qrcode'
import type { PixChave, PixCobranca } from '@ib/contratos/pix'
import { CHAVE_LABEL, normalizeChave } from '../lib/chave'

/**
 * Regras da tela Cobrar com QR Code (H6.5) que não estão na base: tipo do QR Code,
 * validade do dinâmico, situação mostrada, valor digitado e o arquivo da imagem.
 */

export type TipoQr = 'estatico' | 'dinamico'

export const TIPO_LABEL: Record<TipoQr, string> = {
  estatico: 'Estático',
  dinamico: 'Dinâmico',
}

/** O QR Code dinâmico vale por 24 horas a partir de quando foi gerado. */
export const VALIDADE_DINAMICO_HORAS = 24

/**
 * Na demonstração, o estático é o QR Code reutilizável, sem identificador (txid "***"),
 * com ou sem valor; o dinâmico é uma cobrança única: identificador próprio, valor
 * obrigatório e validade. Os dois levam a chave no código, então Ler QR Code lê os dois.
 */
export const tipoDaCobranca = (c: PixCobranca): TipoQr =>
  c.txid === '***' ? 'estatico' : 'dinamico'

export function expiraEm(c: PixCobranca): Date | null {
  if (tipoDaCobranca(c) === 'estatico') return null
  return new Date(new Date(c.criadaEm).getTime() + VALIDADE_DINAMICO_HORAS * 3_600_000)
}

export type Situacao = PixCobranca['status']

/** Situação para mostrar: um dinâmico em aberto passa a "expirada" depois da validade. */
export function situacaoDaCobranca(c: PixCobranca, now = new Date()): Situacao {
  if (c.status !== 'aberta') return c.status
  const fim = expiraEm(c)
  return fim && fim <= now ? 'expirada' : 'aberta'
}

export const SITUACAO_TOM = {
  aberta: 'info',
  paga: 'sucesso',
  expirada: 'atencao',
} as const satisfies Record<Situacao, 'info' | 'sucesso' | 'atencao'>

export const SITUACAO_LABEL: Record<Situacao, string> = {
  aberta: 'Aberta',
  paga: 'Paga',
  expirada: 'Expirada',
}

/** Últimas cobranças, da mais nova à mais antiga. */
export const ultimasCobrancas = (cobrancas: PixCobranca[], n = 10) =>
  [...cobrancas].sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)).slice(0, n)

/** Data e hora como a pessoa lê: "12/12/2026 às 09:30". */
export const dataHora = (iso: string | Date) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm")

/** Só a data: "12/12/2026". */
export const dataCurta = (iso: string) => format(new Date(iso), 'dd/MM/yyyy')

/** Chave como a pessoa lê: "CNPJ · 12.345.678/0001-90". */
export const chaveTexto = (c: Pick<PixChave, 'tipo' | 'valor'>) =>
  `${CHAVE_LABEL[c.tipo]} · ${c.valor}`

/** Como a linha da lista é chamada no leitor de tela e no botão de abrir. */
export const rotuloCobranca = (c: PixCobranca) =>
  `QR Code ${c.descricao ? `"${c.descricao}"` : 'sem descrição'} de ${dataHora(c.criadaEm)}`

/* ---------------- valor ---------------- */

/** Até R$ 99.999.999,99: 10 dígitos com os centavos. */
const MAX_DIGITOS = 10

/** Máscara de dinheiro enquanto digita: "123456" vira "1.234,56". Só números. */
export function maskValor(text: string): string {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_DIGITOS)
  if (!digits) return ''
  const cents = digits.padStart(3, '0')
  const inteiro = cents.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${inteiro},${cents.slice(-2)}`
}

/** "1.234,56" vira 1234.56; vazio vira null (QR Code sem valor definido). */
export function parseValor(masked: string): number | null {
  const digits = masked.replace(/\D/g, '')
  if (!digits) return null
  return Number(digits) / 100
}

/* ---------------- descrição ---------------- */

/**
 * Quantas letras de descrição cabem no código com a chave escolhida. O BR Code guarda
 * chave e descrição no mesmo campo de até 99 letras; assim o que a pessoa digita é
 * exatamente o que quem paga vê.
 */
export function descricaoMax(chave: PixChave | undefined): number {
  if (!chave) return 72
  const usado = 4 + 14 + 4 + normalizeChave(chave.tipo, chave.valor).length + 4
  return Math.max(0, Math.min(72, 99 - usado))
}

/** Descrição como vai no código: sem acentos e só com letras simples (igual ao BR Code). */
export const limparDescricao = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/* ---------------- imagem ---------------- */

/** Nome do arquivo da imagem baixada (só letras e números). */
export function nomeDoArquivo(c: PixCobranca): string {
  const id = tipoDaCobranca(c) === 'estatico' ? c.id : c.txid
  return `qr-code-pix-${id.replace(/[^A-Za-z0-9-]/g, '')}.png`
}

/** Baixa o QR Code como imagem PNG, gerada no navegador (nada sai daqui). */
export async function baixarQrCode(c: PixCobranca): Promise<void> {
  const url = await QRCode.toDataURL(c.payload, {
    errorCorrectionLevel: 'M',
    margin: 4,
    width: 640,
  })
  const a = document.createElement('a')
  a.href = url
  a.download = nomeDoArquivo(c)
  document.body.append(a)
  a.click()
  a.remove()
}
