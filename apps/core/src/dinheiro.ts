import { ErroCore } from './erro.ts'

// Dinheiro do core (SDD-00, R-01 a R-03): sempre inteiro seguro, em centavos.

declare const marca: unique symbol
export type Centavos = number & { readonly [marca]: 'centavos' }

/** Única porta de entrada do tipo `Centavos`: recusa o que não for inteiro seguro (R-01). */
export function centavos(valor: number): Centavos {
  if (!Number.isSafeInteger(valor)) throw new ErroCore('saldo_invalido')
  return valor as Centavos
}

/** Soma conferida (R-02): fora do intervalo seguro vira `422 saldo_invalido`. */
export function somar(a: number, b: number): Centavos {
  return centavos(a + b)
}

export function subtrair(a: number, b: number): Centavos {
  return centavos(a - b)
}

/** Divide por inteiros e arredonda uma vez, "metade para o par" (ABNT NBR 5891, R-03). */
export function dividirArredondando(numerador: bigint, denominador: bigint): bigint {
  if (denominador === 0n) throw new RangeError('Denominador zero.')
  if (denominador < 0n) return dividirArredondando(-numerador, -denominador)
  const quociente = numerador / denominador // trunca para zero
  const resto = numerador % denominador
  const dobro = (resto < 0n ? -resto : resto) * 2n
  if (dobro < denominador) return quociente
  const passo = numerador < 0n ? -1n : 1n
  if (dobro > denominador) return quociente + passo
  return quociente % 2n === 0n ? quociente : quociente + passo
}

/** `valor × numerador ÷ denominador` em bigint, arredondado uma vez no fim (R-03). */
export function fracao(valor: number, numerador: number, denominador: number): Centavos {
  const resultado = dividirArredondando(BigInt(valor) * BigInt(numerador), BigInt(denominador))
  return centavos(Number(resultado))
}

/** Rateio: o resto vai, centavo a centavo, a partir da primeira parte; a soma é o total (R-03). */
export function ratear(total: number, partes: number): Centavos[] {
  if (!Number.isSafeInteger(total) || !Number.isInteger(partes) || partes < 1)
    throw new RangeError('Rateio inválido.')
  const base = Math.trunc(total / partes)
  const resto = total - base * partes
  const passo = resto < 0 ? -1 : 1
  return Array.from({ length: partes }, (_, indice) =>
    centavos(base + (indice < Math.abs(resto) ? passo : 0)),
  )
}
