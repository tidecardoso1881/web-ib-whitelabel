import type { BoletoCore } from '@ib/contratos/core-boletos'
import type {
  AjusteCore,
  ComprovanteCore,
  ContaCore,
  FiltrosExtratoCore,
  LancamentoCore,
  LancamentoExtratoCore,
  OperacaoCore,
  PaginaExtratoCore,
  PeriodoCore,
  SaldoCore,
  TransferenciaCore,
} from '@ib/contratos/core-contas'
import type {
  ConfiguracaoParceiroVersao,
  EstornoCore,
  NovaConfiguracaoParceiro,
} from '@ib/contratos/core-fundacao'
import type {
  AberturaAceita,
  AprovacaoAbertura,
  Empresa,
  Habilitacao,
  LiberacaoConta,
  NovaEmpresa,
  NovoMaster,
  PedidoConta,
  VerificacaoEmpresa,
} from './empresa.ts'
import type { CobrancaDoParceiro } from './cobranca/repositorio.ts'
import type { LinhaTrilha } from './estado.ts'
import type { Leitor } from './leitura-conta.ts'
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
  /**
   * Saldo lido pelo Master vinculado (B-1, B-2). Conta de outro parceiro ou Master, em abertura ou
   * inexistente: sempre `conta_inexistente`. `em` no futuro: `entrada_invalida`.
   */
  saldo(id: string, leitor: Leitor, em?: string): Promise<SaldoCore>
  /**
   * Extrato lido pelo Master vinculado (B-3): filtro, soma e página do mesmo conjunto, cortado em
   * `ateVersao`. Conta que o leitor não vê: `conta_inexistente`. Período acima de 366 dias:
   * `entrada_invalida`.
   */
  extrato(id: string, leitor: Leitor, filtros: FiltrosExtratoCore): Promise<PaginaExtratoCore>
  /**
   * Um lançamento da conta (B-4). Conta que o leitor não vê: `conta_inexistente`. Lançamento que
   * não é desta conta (de outra conta, de outro parceiro ou inexistente): `lancamento_inexistente`.
   */
  lancamento(id: string, leitor: Leitor, lancamento: string): Promise<LancamentoExtratoCore>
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
  /** Jornada PJ (P135). Nenhum destes métodos cria conta, número de conta ou lançamento. */
  habilitar(motivo: string, contexto: Contexto): Promise<Resultado<Habilitacao>>
  cadastrarEmpresa(entrada: NovaEmpresa, contexto: Contexto): Promise<Resultado<Empresa>>
  empresa(id: string): Promise<Empresa>
  verificarEmpresa(
    id: string,
    entrada: VerificacaoEmpresa,
    contexto: Contexto,
  ): Promise<Resultado<Empresa>>
  /** Etapa restrita: pedir a abertura de conta. Só aceita com parceiro habilitado e empresa validada. */
  pedirAbertura(id: string, contexto: Contexto): Promise<Resultado<AberturaAceita>>
  /** Abertura da conta PJ (P136, fluxo B). A conta só nasce na aprovação e só movimenta depois de liberada. */
  pedido(id: string): Promise<PedidoConta>
  aprovarAbertura(
    id: string,
    entrada: AprovacaoAbertura,
    contexto: Contexto,
  ): Promise<Resultado<PedidoConta>>
  vincularMaster(
    conta: string,
    entrada: NovoMaster,
    contexto: Contexto,
  ): Promise<Resultado<PedidoConta>>
  liberarConta(
    conta: string,
    entrada: LiberacaoConta,
    contexto: Contexto,
  ): Promise<Resultado<PedidoConta>>
  /**
   * Porta da cobrança (SDD-07). É o único ponto de acesso das frentes de cobrança: leitura comum de
   * cedente, pagador e boleto e a escrita atômica, sem novo método neste arquivo.
   */
  cobranca(): CobrancaDoParceiro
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
