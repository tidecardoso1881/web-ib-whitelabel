import { addDays, differenceInCalendarDays, format, isValid, parse, parseISO } from 'date-fns'
import { gerarCodigoBoleto, modulo10, modulo11 } from '@/features/cobranca/comum/linhaDigitavel'

/**
 * Leitura e validação das linhas de pagamento da demonstração: boleto (47 dígitos) e convênio
 * (48 dígitos, começa com 8). Os códigos são fictícios e seguem as regras de dígito verificador
 * do mercado (módulo 10 por campo e módulo 11 no geral do boleto) só para a validação ter sentido.
 */

export type TipoCodigo = 'boleto' | 'convenio'

export interface CodigoLido {
  tipo: TipoCodigo
  /** Só os dígitos. */
  linha: string
  valor: number
  /** aaaa-mm-dd */
  vencimento: string
  beneficiario: string
  /** Documento do beneficiário com o miolo escondido. */
  documento: string
  categoria?: string
}

export const MENSAGEM_DV = 'Confira a linha digitável: o dígito verificador não confere'

const BASE_FATOR = parseISO('2025-02-22')

const BENEFICIARIOS = [
  'Papelaria Aurora Exemplo Ltda',
  'Distribuidora Sol Nascente Exemplo',
  'Clínica Bom Dia Exemplo Ltda',
  'Gráfica Rio Claro Exemplo',
  'Serviços Horizonte Exemplo S.A.',
]

const CONVENIOS: Record<string, { nome: string; categoria: string }> = {
  '1': { nome: 'Prefeitura Exemplo · IPTU', categoria: 'Prefeitura' },
  '2': { nome: 'Água Exemplo S.A.', categoria: 'Água' },
  '3': { nome: 'Energia Exemplo S.A.', categoria: 'Energia' },
  '4': { nome: 'Telefonia Exemplo S.A.', categoria: 'Telefonia' },
  '5': { nome: 'DAS · Simples Nacional (exemplo)', categoria: 'DAS' },
}

export const somenteDigitos = (texto: string) => texto.replace(/\D/g, '')

const dataIso = (data: Date) => format(data, 'yyyy-MM-dd')

function documentoMascarado(base: string) {
  const d = base.padStart(8, '0')
  return `${d.slice(0, 2)}.***.***/****-${d.slice(-2)}`
}

function lerBoleto(linha: string): CodigoLido {
  const c1 = linha.slice(0, 10)
  const c2 = linha.slice(10, 21)
  const c3 = linha.slice(21, 32)
  const dvGeral = Number(linha[32])
  const fatorValor = linha.slice(33)
  const camposConferem =
    modulo10(c1.slice(0, 9)) === Number(c1[9]) &&
    modulo10(c2.slice(0, 10)) === Number(c2[10]) &&
    modulo10(c3.slice(0, 10)) === Number(c3[10])
  const campoLivre = c1.slice(4, 9) + c2.slice(0, 10) + c3.slice(0, 10)
  if (!camposConferem || modulo11(c1.slice(0, 4) + fatorValor + campoLivre) !== dvGeral) {
    throw new Error(MENSAGEM_DV)
  }
  const fator = Number(fatorValor.slice(0, 4))
  if (fator < 1000) throw new Error('Confira a linha digitável: o vencimento não é válido')
  const vencimento = dataIso(addDays(BASE_FATOR, fator - 1000))
  const cedente = Number(campoLivre.slice(0, 8))
  return {
    tipo: 'boleto',
    linha,
    valor: Number(fatorValor.slice(4)) / 100,
    vencimento,
    beneficiario: BENEFICIARIOS[cedente % BENEFICIARIOS.length],
    documento: documentoMascarado(String(cedente * 7919)),
  }
}

function lerConvenio(linha: string): CodigoLido {
  const blocos = [0, 12, 24, 36].map((inicio) => linha.slice(inicio, inicio + 12))
  if (blocos.some((bloco) => modulo10(bloco.slice(0, 11)) !== Number(bloco[11]))) {
    throw new Error('Confira o código: o dígito verificador não confere')
  }
  const corpo = blocos.map((bloco) => bloco.slice(0, 11)).join('')
  if (corpo[2] !== '6' || modulo10(corpo.slice(4)) !== Number(corpo[3])) {
    throw new Error('Confira o código: o dígito verificador não confere')
  }
  const convenio = CONVENIOS[corpo[1]]
  if (!convenio) throw new Error('Não reconhecemos o órgão ou a empresa deste código')
  const data = parse(corpo.slice(15, 23), 'yyyyMMdd', new Date())
  if (!isValid(data)) throw new Error('Confira o código: o vencimento não é válido')
  return {
    tipo: 'convenio',
    linha,
    valor: Number(corpo.slice(4, 15)) / 100,
    vencimento: dataIso(data),
    beneficiario: convenio.nome,
    documento: documentoMascarado(corpo.slice(23, 31)),
    categoria: convenio.categoria,
  }
}

/** Lê a linha digitável (47) ou o código de convênio (48). Lança `Error` com a mensagem para a tela. */
export function lerCodigo(texto: string): CodigoLido {
  const linha = somenteDigitos(texto)
  if (linha.length === 48 && linha.startsWith('8')) return lerConvenio(linha)
  if (linha.startsWith('8') && linha.length < 48) {
    throw new Error(`Confira o código: o convênio tem 48 números (faltam ${48 - linha.length})`)
  }
  if (linha.length < 47) {
    throw new Error(`Confira a linha digitável: ela tem 47 números (faltam ${47 - linha.length})`)
  }
  if (linha.length > 47) {
    throw new Error('Confira a linha digitável: há números a mais')
  }
  return lerBoleto(linha)
}

const arredondar = (valor: number) => Math.round(valor * 100) / 100

/** Multa de 2% mais juros de 1% ao mês (pro rata por dia) sobre o valor, só depois do vencimento. */
export function calcularEncargos(valor: number, vencimento: string, hoje = new Date()) {
  const diasAtraso = Math.max(0, differenceInCalendarDays(hoje, parseISO(vencimento)))
  const multa = diasAtraso > 0 ? arredondar(valor * 0.02) : 0
  const juros = diasAtraso > 0 ? arredondar(((valor * 0.01) / 30) * diasAtraso) : 0
  return { diasAtraso, multa, juros, total: arredondar(valor + multa + juros) }
}

/** Gera a linha digitável de exemplo de um boleto (cedente e número fictícios). */
export function gerarLinhaBoleto(
  cedente: number,
  nossoNumero: string,
  vencimento: string,
  valor: number,
) {
  return gerarCodigoBoleto(cedente, nossoNumero, vencimento, valor).linhaDigitavel
}

/** Gera o código de convênio de exemplo. `segmento` vai de 1 a 5 (ver a lista de órgãos fictícios). */
export function gerarCodigoConvenio(
  segmento: 1 | 2 | 3 | 4 | 5,
  vencimento: string,
  valor: number,
  identificacao: string,
) {
  const centavos = String(Math.round(valor * 100)).padStart(11, '0')
  const data = vencimento.replaceAll('-', '')
  const resto = identificacao.replace(/\D/g, '').padStart(21, '0').slice(-21)
  const semDv = centavos + data + resto
  const corpo = `8${segmento}6${modulo10(semDv)}${semDv}`
  return [0, 11, 22, 33]
    .map((inicio) => corpo.slice(inicio, inicio + 11))
    .map((bloco) => bloco + modulo10(bloco))
    .join('')
}

/** Vencimento do DARF: dia 20 do mês seguinte ao período de apuração (aaaa-mm). */
export function vencimentoDarf(periodo: string) {
  const [ano, mes] = periodo.split('-').map(Number)
  return dataIso(new Date(ano, mes, 20))
}
