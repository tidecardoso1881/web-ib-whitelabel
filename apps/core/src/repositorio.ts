import type { BoletoCore } from '@ib/contratos/core-boletos'
import type {
  AjusteCore,
  ComprovanteCore,
  ContaCore,
  LancamentoCore,
  OperacaoCore,
  PeriodoCore,
  TransferenciaCore,
} from '@ib/contratos/core-contas'
import type {
  ConfiguracaoParceiroVersao,
  EstornoCore,
  NovaConfiguracaoParceiro,
} from '@ib/contratos/core-fundacao'
import type { LinhaTrilha } from './estado.ts'
import type { EntradaTrilha } from './trilha.ts'

export { ErroCore } from './erro.ts'
export { repositorioLocal } from './repositorio-arquivo.ts'
export type { LinhaTrilha } from './estado.ts'

/** Quem pede e de onde. Vem dos cabeçalhos (4.1) e é validado antes de chegar aqui. */
export interface Contexto {
  /** `vinculo:<id>`, `operador:<id>` ou `sistema:<id>`. Nunca vem do corpo (R-18). */
  ator: string
  canal?: 'web' | 'app'
  requisicao: string
  motivo?: string
  /** Id da rota (`rotasCoreV1[].id`): é o escopo da chave de idempotência. */
  rota: string
  /** `Idempotency-Key` já conferida com o campo `idempotencia` do corpo. */
  chave?: string
}

/** Resposta de uma escrita. Em erro de negócio guardado, `status` é 409 ou 422 e `corpo` traz o erro. */
export interface Resultado<T = unknown> {
  status: number
  corpo: T
  /** Veio da tabela de idempotência (`Idempotent-Replayed: true`). */
  repetida: boolean
}

export interface SituacaoParceiro {
  situacao: 'ativo' | 'suspenso'
  configurado: boolean
}

/** Tudo que o core faz por um parceiro. Não existe método sem parceiro (R-17). */
export interface RepositorioParceiro {
  situacao(): Promise<SituacaoParceiro | null>
  conta(id: string): Promise<ContaCore>
  listarContas(): Promise<ContaCore[]>
  lancamentos(id: string, periodo: PeriodoCore): Promise<LancamentoCore[]>
  listarBoletos(status?: BoletoCore['status']): Promise<BoletoCore[]>
  transferir(entrada: TransferenciaCore, contexto: Contexto): Promise<Resultado<ComprovanteCore>>
  ajustar(entrada: AjusteCore, contexto: Contexto): Promise<Resultado<LancamentoCore>>
  compensar(id: string, contexto: Contexto): Promise<Resultado<BoletoCore>>
  estornar(entrada: EstornoCore, contexto: Contexto): Promise<Resultado<OperacaoCore>>
  configuracao(): Promise<ConfiguracaoParceiroVersao>
  gravarConfiguracao(
    entrada: NovaConfiguracaoParceiro,
    contexto: Contexto,
  ): Promise<Resultado<ConfiguracaoParceiroVersao>>
}

export interface RepositorioCore {
  doParceiro(id: string): RepositorioParceiro
  /** Restaura a semente (só em `demo`). */
  restaurar(contexto: Contexto): Promise<void>
  /** Confere que o armazenamento responde. */
  saude(): Promise<void>
  /** Grava uma linha de trilha fora de uma escrita (recusas e acessos da retaguarda). */
  registrarTrilha(entrada: EntradaTrilha): Promise<void>
  trilha(): Promise<LinhaTrilha[]>
}
