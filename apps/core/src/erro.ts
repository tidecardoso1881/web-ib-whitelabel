import { catalogoErrosCore, type CodigoErroCore } from '@ib/contratos/core-fundacao'

export type DetalheErro = { campo: string; problema: string }

/** Erro de negócio com código e mensagem do catálogo do contrato (SDD-00, 7.2). */
export class ErroCore extends Error {
  readonly status: number
  readonly erro: CodigoErroCore
  readonly detalhes?: DetalheErro[]
  /** Segundos para o cabeçalho `Retry-After` (503). */
  readonly tenteDepoisDe?: number
  constructor(erro: CodigoErroCore, detalhes?: DetalheErro[]) {
    super(catalogoErrosCore[erro].mensagem)
    this.erro = erro
    this.status = catalogoErrosCore[erro].status
    if (detalhes?.length) this.detalhes = detalhes
    if (erro === 'tente_novamente') this.tenteDepoisDe = 1
  }
}

const problemas: Record<string, string> = {
  invalid_type: 'tipo inválido',
  too_small: 'abaixo do mínimo',
  too_big: 'acima do máximo',
  invalid_format: 'formato inválido',
  invalid_value: 'valor não aceito',
  unrecognized_keys: 'campo não permitido',
  not_multiple_of: 'valor inválido',
}

/** Detalhes do 400: caminho do campo e um problema genérico; nunca o valor recebido. */
export function detalhesDe(erro: {
  issues: readonly { path: PropertyKey[]; code: string }[]
}): DetalheErro[] {
  return erro.issues.slice(0, 20).map((item) => ({
    campo: item.path.map(String).join('.') || '(corpo)',
    problema: problemas[item.code] ?? 'valor inválido',
  }))
}
