import { z } from 'zod'

/** Textos de erro do formulário de contato (H13.2). */
export const mensagens = {
  nome: 'Informe seu nome',
  empresa: 'Informe a empresa',
  email: 'Informe um e-mail válido',
  consentimento: 'Marque para podermos falar com você',
} as const

export const limites = {
  nome: 80,
  empresa: 80,
  cargo: 60,
  email: 120,
  telefone: 16,
  mensagem: 500,
  linkMarca: 8_500,
} as const

/** Um campo de texto obrigatório: sem espaços nas pontas e com limite de tamanho. */
const obrigatorio = (max: number, erro: string) => z.string().trim().min(1, erro).max(max, erro)
const opcional = (max: number) => z.string().trim().max(max).optional()

export const leadSchema = z.object({
  nome: obrigatorio(limites.nome, mensagens.nome),
  empresa: obrigatorio(limites.empresa, mensagens.empresa),
  cargo: opcional(limites.cargo),
  email: z.string().trim().max(limites.email, mensagens.email).pipe(z.email(mensagens.email)),
  telefone: opcional(limites.telefone),
  mensagem: opcional(limites.mensagem),
  linkMarca: opcional(limites.linkMarca),
  consentimento: z.literal(true, { error: mensagens.consentimento }),
})

export type Lead = z.infer<typeof leadSchema>

/** Campos que mostram erro na tela. */
export type CampoComErro = 'nome' | 'empresa' | 'email' | 'consentimento'

/** Primeiro erro de cada campo, ou {} quando está tudo certo. */
export function errosDoLead(entrada: unknown): Partial<Record<CampoComErro, string>> {
  const resultado = leadSchema.safeParse(entrada)
  if (resultado.success) return {}
  const erros: Partial<Record<CampoComErro, string>> = {}
  for (const problema of resultado.error.issues) {
    const campo = problema.path[0] as CampoComErro
    if (!(campo in erros)) erros[campo] = problema.message
  }
  return erros
}

/** Máscara do telefone brasileiro: (11) 91234-5678 ou (11) 1234-5678. */
export function mascararTelefone(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  const ddd = `(${d.slice(0, 2)}) `
  const resto = d.slice(2)
  if (resto.length <= 4) return ddd + resto
  const corte = d.length === 11 ? 7 : 6
  return `${ddd}${d.slice(2, corte)}${d.length > 6 ? '-' + d.slice(corte) : ''}`
}
