import { differenceInCalendarDays, parseISO } from 'date-fns'

export function modulo10(campo: string) {
  const soma = [...campo].reverse().reduce((total, digito, i) => {
    const produto = Number(digito) * (i % 2 === 0 ? 2 : 1)
    return total + (produto > 9 ? produto - 9 : produto)
  }, 0)
  return (10 - (soma % 10)) % 10
}

export function modulo11(campo: string) {
  const soma = [...campo]
    .reverse()
    .reduce((total, digito, i) => total + Number(digito) * (2 + (i % 8)), 0)
  const digito = 11 - (soma % 11)
  return digito > 9 || digito === 0 ? 1 : digito
}

export function gerarCodigoBoleto(
  cedente: number,
  nossoNumero: string,
  vencimento: string,
  valor: number,
) {
  const bancoMoeda = '9999'
  const campoLivre = String(cedente).padStart(8, '0') + nossoNumero.padStart(17, '0')
  const dias = differenceInCalendarDays(parseISO(vencimento), parseISO('2025-02-22'))
  const fator =
    dias < 0
      ? differenceInCalendarDays(parseISO(vencimento), parseISO('1997-10-07'))
      : 1000 + (dias % 9000)
  const fatorValor =
    String(fator).padStart(4, '0') + String(Math.round(valor * 100)).padStart(10, '0')
  const dv = modulo11(bancoMoeda + fatorValor + campoLivre)
  const campos = [
    bancoMoeda + campoLivre.slice(0, 5),
    campoLivre.slice(5, 15),
    campoLivre.slice(15),
  ]
  return {
    codigoBarras: bancoMoeda + dv + fatorValor + campoLivre,
    linhaDigitavel: campos.map((campo) => campo + modulo10(campo)).join('') + dv + fatorValor,
  }
}

export function formatarLinhaDigitavel(linha: string) {
  return linha.replace(
    /^(\d{5})(\d{5})(\d{5})(\d{6})(\d{5})(\d{6})(\d)(\d{14})$/,
    '$1.$2 $3.$4 $5.$6 $7 $8',
  )
}
