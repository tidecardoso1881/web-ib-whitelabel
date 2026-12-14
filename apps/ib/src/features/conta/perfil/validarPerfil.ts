import { atualizarPerfilSchema } from '@/servicos/contratos/usuario'

export interface ValoresPerfil {
  nome: string
  email: string
  celular: string
}

export type ErrosPerfil = Partial<Record<keyof ValoresPerfil, string>>

const mensagens: Record<keyof ValoresPerfil, string> = {
  nome: 'Informe o nome com 3 a 80 caracteres.',
  email: 'Informe um e-mail válido, como nome@empresa.com.br.',
  celular: 'Informe o celular com DDD, como (11) 91234-5678.',
}

const camposSchema = atualizarPerfilSchema.omit({ usuario: true })

/** Máscara do celular enquanto a pessoa digita: (11) 91234-5678 ou (11) 1234-5678. */
export function mascararCelular(texto: string) {
  const d = texto.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  const ddd = d.slice(0, 2)
  const resto = d.slice(2)
  const corte = resto.length > 8 ? 5 : 4
  return resto.length <= corte
    ? `(${ddd}) ${resto}`
    : `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`
}

/** Valida com o mesmo schema do serviço; devolve um erro por campo, em português. */
export function validarPerfil(valores: ValoresPerfil) {
  const r = camposSchema.safeParse(valores)
  if (r.success) return { erros: {} as ErrosPerfil, dados: r.data }
  const erros: ErrosPerfil = {}
  for (const issue of r.error.issues) {
    const campo = issue.path[0]
    if (campo === 'nome' || campo === 'email' || campo === 'celular') {
      erros[campo] = mensagens[campo]
    }
  }
  return { erros, dados: null }
}
