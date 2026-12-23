import type { SaldoCore } from '@ib/contratos/core-contas'
import { ErroCore } from './erro.ts'

// Regra de leitura de conta, comum às rotas `contas.saldo`, `contas.extrato` e `contas.lancamento`
// (item B-1 do mapa core-mapa-aderencia-contas.md). O arquivo e o Postgres só diferem em como
// buscam os dados; a decisão de "pode ler?" e a montagem do saldo ficam aqui, uma vez só.

/** Quem lê. `ator` é o `X-Ator` já validado; `retaguarda` vem do papel do token, nunca do cabeçalho. */
export interface Leitor {
  retaguarda: boolean
  ator?: string
}

export const SITUACAO_EM_ABERTURA = 'em_abertura'

/**
 * O cliente só lê a conta se for o Master vinculado a ela e a conta já tiver saído da abertura
 * (CC-H04, CC-RN-24). A retaguarda lê qualquer conta do parceiro, inclusive em abertura.
 * `pessoasVinculadas` são as pessoas vinculadas a ESTA conta deste parceiro.
 */
export function podeLer(
  conta: { situacao: string },
  pessoasVinculadas: readonly string[],
  leitor: Leitor,
): boolean {
  if (leitor.retaguarda) return true
  if (conta.situacao === SITUACAO_EM_ABERTURA) return false
  return leitor.ator !== undefined && pessoasVinculadas.includes(leitor.ator)
}

/**
 * Toda recusa de leitura é a mesma: conta de outro parceiro, de outro Master, sem `X-Ator`, em
 * abertura ou que não existe. Nada na resposta distingue uma da outra.
 */
export function contaNaoApareceAoLeitor() {
  return new ErroCore('conta_inexistente')
}

/** `em` no futuro (data contábil do parceiro) é `400 entrada_invalida`. `hoje` vem do relógio do repositório. */
export function conferirDataDoSaldo(em: string | undefined, hoje: string) {
  if (em !== undefined && em > hoje)
    throw new ErroCore('entrada_invalida', [{ campo: 'em', problema: 'valor não aceito' }])
}

/** Saldo a devolver. Sprint 1 (P-9): sem bloqueio de saldo, `bloqueado` é 0 e `disponivel` = `saldo`. */
export function montarSaldo(conta: string, saldo: number, em: string | undefined): SaldoCore {
  const bloqueado = 0
  return { conta, saldo, bloqueado, disponivel: saldo - bloqueado, em: em ?? null }
}

/**
 * Saldo no fim do dia `em` no repositório em arquivo: a soma dos lançamentos até a data (CC-RN-33),
 * que é o `saldoApos` do último deles. Somar não depende da ordem em que o arquivo os guarda (do mais
 * novo para o mais antigo). Sem lançamento até a data, 0.
 */
export function saldoNoFimDoDia(
  lancamentos: readonly { data: string; valor: number }[],
  em: string,
): number {
  return lancamentos
    .filter((item) => item.data.slice(0, 10) <= em)
    .reduce((soma, item) => soma + item.valor, 0)
}
