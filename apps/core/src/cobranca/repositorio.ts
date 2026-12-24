import type { Cliente } from '../postgres-escrita.ts'
import type { Efeito } from '../efeitos.ts'
import type { Estado } from '../estado.ts'
import type { Contexto, Resultado } from '../repositorio.ts'
import type { BoletoCobrancaArquivo, BoletoRegistroArquivo } from './estado.ts'

// Porta do repositório da cobrança (SDD-07; mapa de aderência 4.1). É o que as frentes de cobrança
// usam para ler e gravar sem editar `repositorio*.ts` nem `estado.ts`. Duas implementações, a mesma
// porta: `arquivo.ts` (estado em `core.json`) e `postgres.ts` (tabelas da `0010_cobranca_base`).
// Chega pelo `RepositorioParceiro.cobranca()`: não existe método sem parceiro (R-17).

/** Conta que a cobrança enxerga: só o que o roteador e as frentes precisam. */
export interface ContaDaCobranca {
  id: string
  situacao: string
}

export interface CedenteDaCobranca {
  id: string
  conta: string
  nome: string
  documento: string
  codigoCedente: string
  ultimoNossoNumero: number
  situacao: 'ativo' | 'inativo'
  criadoPor: string
  criadoEm: string
}

/** Pagador com os dados da versão vigente (a maior versão). */
export interface PagadorDaCobranca {
  id: string
  conta: string
  versao: number
  nome: string
  documento: string
  email: string
  telefone: string | null
  cep: string
  endereco: string
  /** `null` = "Sem grupo". */
  grupo: string | null
  criadoEm: string
}

export interface GrupoDaCobranca {
  nome: string
  criadoPor: string
  criadoEm: string
}

/** Boleto com a versão de registro vigente (`boleto.versao_registro`). */
export type BoletoDaCobranca = BoletoCobrancaArquivo & { registro: BoletoRegistroArquivo }

export interface FeriadoNacional {
  data: string
  nome: string
}

/**
 * Escrita atômica na implementação em arquivo: roda o efeito sobre o estado inteiro e grava
 * idempotência (6.2), trilha e arquivo num passo só. A frente mexe só em `estado.cobranca`.
 */
export interface EscritaEmArquivo {
  escrever<T>(
    contexto: Contexto,
    corpoNormalizado: unknown,
    statusOk: 200 | 201,
    efeito: (estado: Estado, instante: Date) => Efeito<T>,
  ): Promise<Resultado<T>>
  /** Leitura serializada com as escritas, sobre o estado inteiro. */
  ler<T>(leitura: (estado: Estado) => T): Promise<T>
}

/**
 * Escrita atômica no Postgres: abre a transação (tetos da 6.1), confere a idempotência, roda o efeito
 * com o cliente da transação (a frente trava as linhas que precisa com `SELECT ... FOR UPDATE`) e grava
 * idempotência e trilha na mesma transação. Impasse repete a transação inteira; recusa de negócio com
 * chave é guardada como em `repositorio-postgres.ts`.
 */
export interface EscritaEmPostgres {
  escrever<T>(
    contexto: Contexto,
    corpoNormalizado: unknown,
    statusOk: 200 | 201,
    efeito: (cliente: Cliente, instante: Date) => Promise<Efeito<T>>,
  ): Promise<Resultado<T>>
  /** Leitura numa transação sem trava, vendo a fotografia confirmada. */
  ler<T>(leitura: (cliente: Cliente) => Promise<T>): Promise<T>
}

export interface CobrancaDoParceiro {
  /** `arquivo` ou `postgres`: a frente escolhe a escrita certa (`escritaEmArquivo` ou `escritaEmPostgres`). */
  readonly armazenamento: 'arquivo' | 'postgres'
  readonly escritaEmArquivo?: EscritaEmArquivo
  readonly escritaEmPostgres?: EscritaEmPostgres

  /**
   * Instante do relógio do repositório (o mesmo do resto do Core): fixo em teste e em demo, o real em
   * produção. As rotas usam este e nunca `new Date()`.
   */
  agora(): Date

  /**
   * Regra D1: a conta só aparece ao Master vinculado a ela, e depois de sair da abertura. Conta de outro
   * parceiro, de outro Master, em abertura, interna, sem `X-Ator` ou que não existe: sempre
   * `404 conta_inexistente`, sem nada que distinga uma da outra.
   */
  contaDoMaster(conta: string, ator: string | undefined): Promise<ContaDaCobranca>

  /** Cedentes da conta, ativos e inativos, do mais antigo para o mais novo. */
  cedentes(conta: string): Promise<CedenteDaCobranca[]>
  /** `null` se o cedente não é desta conta (ou deste parceiro). */
  cedente(conta: string, id: string): Promise<CedenteDaCobranca | null>
  /** Pagadores vigentes da conta, do mais antigo para o mais novo. */
  pagadores(conta: string): Promise<PagadorDaCobranca[]>
  pagador(conta: string, id: string): Promise<PagadorDaCobranca | null>
  grupos(conta: string): Promise<GrupoDaCobranca[]>
  /** Boletos da conta, do mais novo para o mais antigo, cada um com a versão de registro vigente. */
  boletos(conta: string): Promise<BoletoDaCobranca[]>
  boleto(conta: string, id: string): Promise<BoletoDaCobranca | null>
  /** Feriados nacionais (D7-04), em ordem de data. */
  feriados(): Promise<FeriadoNacional[]>
}
