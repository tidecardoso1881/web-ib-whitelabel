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
    case 'sem_permissao':
    case 'produto_indisponivel':
      return new ErroBff(403, 'sem_permissao', 'Você não tem permissão para esta operação.')
    case 'operacao_inexistente':
      return new ErroBff(404, 'nao-encontrado', 'Operação não encontrada.')
    case 'parceiro_indisponivel':
      return new ErroBff(404, 'parceiro_indisponivel', 'Serviço indisponível.')
    case 'valor_acima_do_limite':
    case 'conta_indisponivel':
      return new ErroBff(422, 'limite', 'Valor acima do permitido ou conta indisponível.')
    case 'tente_novamente':
      return new ErroBff(503, 'tente_novamente', 'Serviço ocupado. Tente de novo em instantes.')
    default:
      return indisponivel()
  }
}
