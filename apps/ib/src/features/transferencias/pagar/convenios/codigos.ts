import { lerCodigo, somenteDigitos } from '../comum/codigoPagamento'

const TAMANHO = 48
const MENSAGEM_VAZIO = 'Informe o código de barras do convênio, com 48 números.'

/** 4 blocos de 12 números separados por espaço. */
export const mascararConvenio = (texto: string) =>
  (
    somenteDigitos(texto)
      .slice(0, TAMANHO)
      .match(/\d{1,12}/g) ?? []
  ).join(' ')

export function validarConvenio(texto: string) {
  const digitos = somenteDigitos(texto)
  if (!digitos) return MENSAGEM_VAZIO
  if (!digitos.startsWith('8')) {
    return 'Confira o código: o convênio começa com 8 e tem 48 números. Para boleto, use a aba Boleto.'
  }
  try {
    lerCodigo(digitos)
  } catch (erro) {
    return erro instanceof Error ? erro.message : 'Confira o código do convênio.'
  }
}

/** Converte mm/aaaa em aaaa-mm; recusa mês inexistente e período futuro. */
export function periodoIso(texto: string, hoje = new Date()) {
  const [mes, ano] = texto.split('/').map(Number)
  if (!mes || !ano || String(ano).length !== 4 || mes < 1 || mes > 12) return undefined
  if (ano < 2000 || ano * 12 + mes > hoje.getFullYear() * 12 + hoje.getMonth() + 1) {
    return undefined
  }
  return `${ano}-${String(mes).padStart(2, '0')}`
}
