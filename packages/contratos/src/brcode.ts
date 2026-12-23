import { detectChaveTipo } from './chavePix.ts'

// BR Code do Pix (padrão EMV do Banco Central): o texto do QR Code e do "copia e cola".
// Item PX-K0 do mapa `gestao-projeto/arquitetura/core-mapa-aderencia-pix.md` (SDD-05 4.5): o Core
// lê o código na consulta (`pix.consultas.criar`, via `codigo`). Mesma função para o Core e, depois,
// para o IB, que hoje tem a sua em `apps/ib/src/features/pix/lib/brcode.ts` (a troca não é desta etapa).
// Diferença da versão do IB: o valor é em centavos inteiros (R-01), nunca em reais com vírgula
// flutuante. Só lê e monta o texto; nada de rede.
//
// Pergunta aberta, sem fonte no repositório: o campo do BR Code que marca Pix Saque e Troco
// (`modalidade_nao_aceita`, RN-PIX-48). Por isso `lerBrCode` ainda não distingue essa modalidade.

export type BrCodeEntrada = {
  /** Chave já normalizada. */
  chave: string
  /** Nome de quem recebe; vai sem acento e com até 25 letras. */
  nome: string
  /** Cidade de quem recebe; sem acento, até 15 letras. */
  cidade: string
  /** Sem valor, quem paga digita (QR Code estático "sem valor definido"). */
  valorCentavos?: number | null
  /** Identificador da cobrança: letras e números, até 25. Padrão "***" (sem identificador). */
  txid?: string
  /** Mensagem para quem paga, até 72 letras. */
  descricao?: string
}

export type BrCodeLido = {
  /** Chave de quem recebe. Vazia nos QR Codes dinâmicos, que trazem só o endereço (`url`). */
  chave: string
  /** QR Code dinâmico: endereço da cobrança no banco de quem recebe (sem "https://"). */
  url: string | null
  tipo: 'estatico' | 'dinamico'
  nome: string
  cidade: string
  /** Nulo = quem paga digita. */
  valorCentavos: number | null
  txid: string
  descricao: string | null
}

const GUI = 'br.gov.bcb.pix'

const simples = (texto: string, max: number) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, max)

function campo(id: string, valor: string) {
  if (valor.length > 99) throw new Error(`Campo ${id} do BR Code passa de 99 letras`)
  return `${id}${String(valor.length).padStart(2, '0')}${valor}`
}

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), em 4 letras hexadecimais maiúsculas. */
export function crc16(texto: string): string {
  let crc = 0xffff
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** "12.34" ou "12" vira 1234; qualquer outra forma (vírgula, sinal, zero) vira null. */
function centavosDoTexto(texto: string): number | null {
  const achado = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(texto)
  if (!achado) return null
  const centavos = Number(achado[1]) * 100 + Number((achado[2] ?? '').padEnd(2, '0'))
  return centavos > 0 ? centavos : null
}

/** Monta o BR Code estático (copia e cola) a partir dos dados da cobrança. */
export function montarBrCode(entrada: BrCodeEntrada): string {
  const txid = (entrada.txid ?? '***').replace(/[^A-Za-z0-9*]/g, '').slice(0, 25) || '***'
  // O campo 26 inteiro cabe em 99 letras: a descrição usa só o espaço que sobra.
  const base = campo('00', GUI) + campo('01', entrada.chave)
  const sobra = 99 - base.length - 4
  const descricao =
    entrada.descricao && sobra > 0 ? simples(entrada.descricao, Math.min(72, sobra)) : ''
  const conta = base + (descricao ? campo('02', descricao) : '')
  const valor = entrada.valorCentavos
  if (valor !== undefined && valor !== null && (!Number.isSafeInteger(valor) || valor < 0))
    throw new Error('Valor do BR Code precisa ser um inteiro de centavos')
  const reais = valor ? `${Math.floor(valor / 100)}.${String(valor % 100).padStart(2, '0')}` : ''
  const corpo =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    (reais ? campo('54', reais) : '') +
    campo('58', 'BR') +
    campo('59', simples(entrada.nome, 25) || 'RECEBEDOR') +
    campo('60', simples(entrada.cidade, 15) || 'SAO PAULO') +
    campo('62', campo('05', txid)) +
    '6304'
  return corpo + crc16(corpo)
}

function lerCampos(texto: string): Map<string, string> | null {
  const saida = new Map<string, string>()
  let i = 0
  while (i < texto.length) {
    const id = texto.slice(i, i + 2)
    const tamanhoTexto = texto.slice(i + 2, i + 4)
    // Só dois dígitos: "-4", " 4" ou "4." fariam o laço não andar.
    if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(tamanhoTexto)) return null
    const tamanho = Number(tamanhoTexto)
    if (i + 4 + tamanho > texto.length) return null
    saida.set(id, texto.slice(i + 4, i + 4 + tamanho))
    i += 4 + tamanho
  }
  return saida
}

/**
 * Lê um BR Code. Devolve `null` se o texto não for um Pix válido (formato, CRC, chave ou valor):
 * o Core responde `422 codigo_pix_invalido`. Aceita espaços e quebras de linha nas pontas.
 */
export function lerBrCode(bruto: string): BrCodeLido | null {
  const texto = bruto.trim()
  if (texto.length < 30 || texto.length > 512 || !texto.startsWith('000201')) return null
  const posicaoCrc = texto.length - 8
  if (texto.slice(posicaoCrc, posicaoCrc + 4) !== '6304') return null
  if (crc16(texto.slice(0, posicaoCrc + 4)) !== texto.slice(posicaoCrc + 4).toUpperCase())
    return null
  const topo = lerCampos(texto)
  if (!topo) return null
  const conta = lerCampos(topo.get('26') ?? '')
  if (!conta || conta.get('00')?.toLowerCase() !== GUI) return null
  const chave = conta.get('01') ?? ''
  const url = conta.get('25') || null
  if (!chave && !url) return null
  // Estático: a chave precisa ser uma chave Pix de verdade (CPF, CNPJ, e-mail, celular ou aleatória).
  if (chave && !detectChaveTipo(chave)) return null
  const valorTexto = topo.get('54')
  const valorCentavos = valorTexto === undefined ? null : centavosDoTexto(valorTexto)
  if (valorTexto !== undefined && valorCentavos === null) return null
  const extra = lerCampos(topo.get('62') ?? '')
  return {
    chave,
    url,
    tipo: url ? 'dinamico' : 'estatico',
    nome: topo.get('59') ?? '',
    cidade: topo.get('60') ?? '',
    valorCentavos,
    txid: extra?.get('05') ?? '***',
    descricao: conta.get('02') || null,
  }
}
