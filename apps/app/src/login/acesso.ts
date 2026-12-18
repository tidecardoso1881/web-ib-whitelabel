import { z } from 'zod'

export const cpfDemo = '123.456.789-09'
export const senhaDemo = '48270536'

export function mascararCpf(valor: string) {
  return valor
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3}\.\d{3})(\d)/, '$1.$2')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2')
}

const cpf = z
  .string()
  .regex(/^\d{11}$/)
  .refine((valor) => {
    if (/^(\d)\1+$/.test(valor)) return false
    return [9, 10].every((tamanho) => {
      const soma = [...valor.slice(0, tamanho)].reduce(
        (total, n, i) => total + Number(n) * (tamanho + 1 - i),
        0,
      )
      return ((soma * 10) % 11) % 10 === Number(valor[tamanho])
    })
  })
export function erroCpf(valor: string) {
  if (!cpf.safeParse(valor.replace(/[.-]/g, '')).success) return 'CPF inválido. Confira os números.'
  if (mascararCpf(valor) !== cpfDemo) return 'Este CPF não pertence à conta de demonstração.'
}

const senha = z
  .string()
  .regex(/^\d{8}$/)
  .refine(
    (valor) =>
      new Set(valor).size === 8 &&
      !['012345678901234', '987654321098765'].some((seq) => seq.includes(valor)),
  )

export function erroSenha(valor: string, repetir: string) {
  if (!senha.safeParse(valor).success) return 'Use oito números diferentes, fora de sequência.'
  if (valor !== repetir) return 'As senhas não coincidem.'
}

export function sortearPares() {
  const numeros = [...'0123456789']
  for (let i = numeros.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[numeros[i], numeros[j]] = [numeros[j], numeros[i]]
  }
  return Array.from({ length: 5 }, (_, i) => numeros.slice(i * 2, i * 2 + 2).join(''))
}

export function confere(pares: string[]) {
  return (
    pares.length === senhaDemo.length &&
    pares.every((par, i) => par.length === 2 && par.includes(senhaDemo[i]))
  )
}
