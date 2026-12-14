import { format } from 'date-fns'
import { parseValor } from '../agendado/agenda'

/** Regras do Devolver Pix (H6.8): motivos, validação do valor e do motivo. */

export type Parte = 'total' | 'parcial'

export const MOTIVOS = [
  { value: 'duplicidade', label: 'Pagamento em duplicidade' },
  { value: 'valor-errado', label: 'Valor errado' },
  { value: 'nao-reconheco', label: 'Não reconheço' },
  { value: 'outro', label: 'Outro' },
]

export const MOTIVO_OUTRO_MAX = 140

export interface Erros {
  valor?: string
  motivo?: string
  outro?: string
}

export const dataHoraBR = (iso: string) => format(new Date(iso), 'dd/MM/yyyy HH:mm')

/** Texto do motivo que vai para a devolução. */
export function motivoTexto(motivo: string, outro: string) {
  if (motivo === 'outro') return outro.trim()
  return MOTIVOS.find((m) => m.value === motivo)?.label ?? ''
}

const formatar = (v: number) => v.toFixed(2).replace('.', ',')

export function validarDevolucao(entrada: {
  parte: Parte
  valorTexto: string
  disponivel: number
  motivo: string
  outro: string
  /** "Ocultar valores" ligado: a mensagem não mostra o número. */
  ocultarValores?: boolean
}): Erros {
  const erros: Erros = {}
  if (entrada.parte === 'parcial') {
    const v = parseValor(entrada.valorTexto)
    if (v <= 0) erros.valor = 'Digite um valor maior que zero'
    else if (Math.round(v * 100) > Math.round(entrada.disponivel * 100))
      erros.valor = entrada.ocultarValores
        ? 'O valor passa do disponível'
        : `O valor passa do disponível (R$ ${formatar(entrada.disponivel)})`
  }
  if (!entrada.motivo) erros.motivo = 'Escolha um motivo'
  else if (entrada.motivo === 'outro') {
    const texto = entrada.outro.trim()
    if (!texto) erros.outro = 'Conte o motivo'
    else if (texto.length > MOTIVO_OUTRO_MAX) erros.outro = `Use até ${MOTIVO_OUTRO_MAX} caracteres`
  }
  return erros
}
