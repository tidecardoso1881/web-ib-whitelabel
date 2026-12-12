import type { PixCobranca } from '@/demo/pix'
import { parseBrCode } from '../lib/brcode'
import { detectChaveTipo, formatChave, type ChaveTipo } from '../lib/chave'

/**
 * Ler QR Code (H6.10): validação extra do texto lido do QR Code, por cima do `parseBrCode`
 * da base. O texto vem de fora (imagem, câmera ou colado), então nada dele é confiável:
 * - o valor tem de estar no formato do Banco Central ("123.45"), sem notação científica;
 * - nome, cidade e descrição perdem caracteres de controle e de direção de texto (que
 *   poderiam disfarçar o nome de quem recebe) e são cortados no tamanho do padrão;
 * - a chave tem de ser uma chave Pix válida; o endereço do QR dinâmico só é mostrado, nunca
 *   aberto nem buscado.
 * Nada aqui vira HTML: a tela mostra tudo como texto.
 */

export interface QrPix {
  /** Texto original, já sem espaços nas pontas. */
  payload: string
  nome: string
  cidade: string
  /** null: quem paga digita o valor. */
  valor: number | null
  /** Chave com a máscara do tipo, para mostrar. Vazia no QR dinâmico. */
  chave: string
  chaveTipo: ChaveTipo | null
  /** QR dinâmico: endereço da cobrança no banco de quem recebe (só para mostrar). */
  url?: string
  /** Identificador da cobrança; undefined quando o QR não tem ("***"). */
  txid?: string
  descricao?: string
}

/** Maior valor aceito num QR Code da demonstração (o campo do padrão tem até 13 letras). */
export const VALOR_MAXIMO_QR = 9_999_999_999.99

// Controle (C0, DEL, C1) e marcas invisíveis de direção do texto: tirar é o objetivo.
// oxlint-disable-next-line no-control-regex
const INVISIVEIS = /[\u0000-\u001F\u007F-\u009F­؜᠎​-‏‪-‮⁠-⁩﻿]/g

/** Texto vindo do QR Code, pronto para mostrar: sem invisíveis, espaços simples, cortado. */
export function textoSeguro(texto: string | undefined, max: number): string {
  return (texto ?? '')
    .replace(/[\t\n\v\f\r]/g, ' ')
    .replace(INVISIVEIS, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/** Lê só os campos de primeiro nível (id, tamanho, valor) para conferir o formato do valor. */
function campoBruto(texto: string, alvo: string): string | undefined {
  let i = 0
  while (i + 4 <= texto.length) {
    const id = texto.slice(i, i + 2)
    const len = Number(texto.slice(i + 2, i + 4))
    if (!Number.isInteger(len)) return undefined
    if (id === alvo) return texto.slice(i + 4, i + 4 + len)
    i += 4 + len
  }
  return undefined
}

const VALOR_FORMATO = /^\d{1,10}(\.\d{1,2})?$/
const URL_FORMATO = /^[a-z0-9.-]+\.[a-z]{2,}(\/[A-Za-z0-9._~%/-]*)?$/i
const TXID_FORMATO = /^[A-Za-z0-9]{1,35}$/

/**
 * Lê o texto de um QR Code e devolve os dados do Pix, ou null se não for um Pix que
 * possamos pagar com segurança. Mesma regra para imagem, câmera e código colado.
 */
export function lerQrPix(bruto: string | null | undefined): QrPix | null {
  if (typeof bruto !== 'string') return null
  const payload = bruto.trim()
  const br = parseBrCode(payload)
  if (!br) return null

  const valorTxt = campoBruto(payload, '54')
  if (valorTxt !== undefined && !VALOR_FORMATO.test(valorTxt)) return null
  if (br.valor !== null && (!Number.isFinite(br.valor) || br.valor > VALOR_MAXIMO_QR)) return null

  const nome = textoSeguro(br.nome, 25)
  if (!nome) return null

  let chave = ''
  let chaveTipo: ChaveTipo | null = null
  let url: string | undefined
  if (br.chave) {
    // No QR Code o celular vem com +55; para reconhecer o tipo, tiramos o código do país.
    const semPais = /^\+55\d{11}$/.test(br.chave) ? br.chave.slice(3) : br.chave
    chaveTipo = detectChaveTipo(semPais)
    if (!chaveTipo) return null
    chave = formatChave(chaveTipo, semPais)
  } else {
    url = textoSeguro(br.url, 77)
    if (!URL_FORMATO.test(url)) return null
  }

  const txid = br.txid && br.txid !== '***' && TXID_FORMATO.test(br.txid) ? br.txid : undefined
  const descricao = textoSeguro(br.descricao, 72) || undefined

  return {
    payload,
    nome,
    cidade: textoSeguro(br.cidade, 15),
    valor: br.valor,
    chave,
    chaveTipo,
    url,
    txid,
    descricao,
  }
}

/**
 * H6.10-e: a cobrança da própria conta que gerou este QR Code. Só vale o código idêntico:
 * comparar só o identificador deixaria um QR de terceiro (com o mesmo txid) se passar
 * por cobrança da conta e ganhar o aviso de confiança.
 */
export function cobrancaDoQr(qr: QrPix, cobrancas: PixCobranca[]): PixCobranca | undefined {
  return cobrancas.find((c) => c.payload === qr.payload)
}

/** Valor digitado ("1.234,56", "1234,5" ou "1234.56") em número; null se não for valor. */
export function parseValor(texto: string): number | null {
  const t = texto.replace(/\s|R\$/g, '')
  if (!t) return null
  let normal: string
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t) || /^\d+(,\d{1,2})?$/.test(t)) {
    normal = t.replace(/\./g, '').replace(',', '.')
  } else if (/^\d+\.\d{1,2}$/.test(t)) {
    normal = t
  } else {
    return null
  }
  const v = Number(normal)
  return Number.isFinite(v) ? v : null
}
