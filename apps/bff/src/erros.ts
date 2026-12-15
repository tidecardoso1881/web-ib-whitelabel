import type { z } from 'zod'

export class ErroBff extends Error {
  readonly status: number
  readonly erro: string
  constructor(status: number, erro: string, mensagem: string) {
    super(mensagem)
    this.status = status
    this.erro = erro
  }
}

export function invalida() {
  return new ErroBff(400, 'validacao', 'Confira os dados enviados.')
}

export function validar<T>(schema: z.ZodType<T>, entrada: unknown) {
  const resultado = schema.safeParse(entrada)
  if (!resultado.success) throw invalida()
  return resultado.data
}

export function indisponivel() {
  return new ErroBff(502, 'indisponivel', 'O serviço está indisponível no momento.')
}

export function traduzirErro(codigo: unknown) {
  switch (codigo) {
    case 'saldo_insuficiente':
      return new ErroBff(422, 'limite', 'Saldo insuficiente.')
    case 'conta_inexistente':
      return new ErroBff(404, 'nao-encontrado', 'Conta não encontrada.')
    case 'chave_em_uso':
      return new ErroBff(409, 'validacao', 'Identificador já usado em outra transferência.')
    case 'saldo_invalido':
      return new ErroBff(422, 'limite', 'Saldo acima do limite.')
    case 'entrada_invalida':
      return invalida()
    default:
      return indisponivel()
  }
}
