// Linha digitável e código de barras do boleto (COB-D1; SDD-07 CB-03 e CB-04). Funções puras, sem
// relógio, sem estado e sem banco: a mesma entrada dá sempre a mesma saída. Os dois códigos saem da
// mesma função e dos mesmos dados (RC-10). Paridade com `gerarCodigoBoleto` do IB
// (`apps/ib/src/features/cobranca/comum/linhaDigitavel.ts`), para a migração não mudar linhas.

const DIA_EM_MS = 86_400_000

/** Dias corridos entre duas datas `AAAA-MM-DD`, sem fuso (UTC puro). */
export function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(ate + 'T00:00:00Z') - Date.parse(de + 'T00:00:00Z')) / DIA_EM_MS)
}

/** Módulo 10 dos três campos da linha digitável (pesos 2 e 1, da direita para a esquerda). */
export function modulo10(campo: string): number {
  const soma = [...campo].reverse().reduce((total, digito, i) => {
    const produto = Number(digito) * (i % 2 === 0 ? 2 : 1)
    return total + (produto > 9 ? produto - 9 : produto)
  }, 0)
  return (10 - (soma % 10)) % 10
}

/** Módulo 11 do dígito geral do código de barras (pesos de 2 a 9, da direita para a esquerda). */
export function modulo11(campo: string): number {
  const soma = [...campo]
    .reverse()
    .reduce((total, digito, i) => total + Number(digito) * (2 + (i % 8)), 0)
  const digito = 11 - (soma % 11)
  return digito > 9 || digito === 0 ? 1 : digito
}

/**
 * Fator de vencimento (CB-04): até 21/02/2025, dias desde 07/10/1997 (o 21/02/2025 dá 9999); a partir
 * de 22/02/2025, `1000 + (dias desde 22/02/2025 mod 9000)`. A regra de reinício está "verificar" (RC-11).
 * Data anterior a 07/10/1997 não tem fator: é defeito de quem chama, nunca código truncado.
 */
export function fatorDeVencimento(vencimento: string): number {
  const dias = diasEntre('2025-02-22', vencimento)
  const fator = dias < 0 ? diasEntre('1997-10-07', vencimento) : 1000 + (dias % 9000)
  if (!Number.isInteger(fator) || fator < 0)
    throw new RangeError('Vencimento fora do intervalo do fator.')
  return fator
}

export interface DadosDoCodigo {
  /** Código do banco, 3 dígitos (`configuracao.banco.codigo`). A moeda `9` é fixa. */
  banco: string
  /** Código do cedente, até 8 dígitos. */
  codigoCedente: string
  /** Nosso número, até 17 dígitos (o do Core tem 10). */
  nossoNumero: string
  /** `AAAA-MM-DD`, o vencimento como informado (CB-06). */
  vencimento: string
  valorCentavos: number
}

export interface CodigoDoBoleto {
  /** 44 dígitos. */
  codigoBarras: string
  /** 47 dígitos, sem pontos nem espaços. */
  linhaDigitavel: string
}

/** Campo livre da simulação (CB-03): código do cedente com 8 dígitos + nosso número com 17. */
export function gerarCodigoBoleto(dados: DadosDoCodigo): CodigoDoBoleto {
  const { banco, codigoCedente, nossoNumero, vencimento, valorCentavos } = dados
  if (!/^\d{3}$/.test(banco)) throw new RangeError('Código do banco inválido.')
  if (!/^\d{1,8}$/.test(codigoCedente)) throw new RangeError('Código do cedente inválido.')
  if (!/^\d{1,17}$/.test(nossoNumero)) throw new RangeError('Nosso número inválido.')
  if (!Number.isInteger(valorCentavos) || valorCentavos < 0 || valorCentavos > 9_999_999_999)
    throw new RangeError('Valor fora do intervalo do código de barras.')
  const bancoMoeda = banco + '9'
  const campoLivre = codigoCedente.padStart(8, '0') + nossoNumero.padStart(17, '0')
  const fatorValor =
    String(fatorDeVencimento(vencimento)).padStart(4, '0') + String(valorCentavos).padStart(10, '0')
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
