import type {
  FiltrosExtratoCore,
  LancamentoCore,
  LancamentoExtratoCore,
  PaginaExtratoCore,
  SaldoCore,
} from '@ib/contratos/core-contas'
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

// ---------------------------------------------------------------------------------------------
// Extrato e lançamento (B-3 e B-4; CC-H08, CC-H09). O Postgres filtra, soma e pagina no banco; o
// arquivo faz o mesmo em memória com as funções abaixo. Os dois seguem a mesma regra de período,
// de corte (`ateVersao`) e de "o que é entrada e saída".

export const DIAS_PADRAO_DO_EXTRATO = 30
export const DIAS_MAXIMOS_DO_EXTRATO = 366
export const TAMANHO_PADRAO_DO_EXTRATO = 20

const DIA_EM_MS = 86_400_000
const dias = (data: string) => Date.parse(data + 'T00:00:00Z') / DIA_EM_MS
const somarDias = (data: string, quantidade: number) =>
  new Date((dias(data) + quantidade) * DIA_EM_MS).toISOString().slice(0, 10)

/** Lançamento que não existe nesta conta: o mesmo erro para o de outra conta e o de outro parceiro. */
export function lancamentoNaoApareceAoLeitor() {
  return new ErroCore('lancamento_inexistente')
}

/**
 * Período efetivo (C-11): sem datas, os últimos 30 dias contando hoje; só `de`, até hoje; só `ate`,
 * 30 dias até ele. Mais de 366 dias (pontas incluídas) é `400 entrada_invalida`.
 */
export function periodoDoExtrato(de: string | undefined, ate: string | undefined, hoje: string) {
  const fim = ate === undefined || ate > hoje ? hoje : ate // `ate` no futuro vira hoje (C-11, CC-RN-46)
  const inicio = de ?? somarDias(fim, 1 - DIAS_PADRAO_DO_EXTRATO)
  if (inicio > fim || dias(fim) - dias(inicio) + 1 > DIAS_MAXIMOS_DO_EXTRATO)
    throw new ErroCore('entrada_invalida', [{ campo: 'de', problema: 'período não aceito' }])
  return { de: inicio, ate: fim }
}

/** Minúsculas e sem acento: a comparação de `tipo` e da busca `q` (C-13, CC-RN-48). */
export const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Padrão `LIKE` (sobre texto já sem acento) que procura o literal: `%`, `_` e `\` do cliente não viram curinga. */
export const padraoDeBusca = (texto: string) =>
  '%' + semAcento(texto).replace(/[\\%_]/g, '\\$&') + '%'

/** Lançamento do arquivo já com os campos que o extrato exige e a versão da conta. */
export interface LancamentoLido {
  lancamento: LancamentoExtratoCore
  versao: number
}

/**
 * Lançamentos do arquivo (do mais novo para o mais antigo, como ele guarda) prontos para o extrato.
 * A versão é a posição contada do mais antigo. Lançamento de arquivo antigo sem `operacao`,
 * `saldoApos` ou `dataContabil` ganha os três: o saldo se refaz de trás para a frente a partir do
 * saldo da conta.
 */
export function lancamentosLidos(
  daConta: readonly LancamentoCore[],
  saldoDaConta: number,
): LancamentoLido[] {
  let saldo = saldoDaConta
  return daConta.map((item, indice) => {
    const saldoApos = item.saldoApos ?? saldo
    saldo = saldoApos - item.valor
    return {
      versao: daConta.length - indice,
      lancamento: {
        ...item,
        operacao: item.operacao ?? 'sem-operacao:' + item.id,
        saldoApos,
        dataContabil: item.dataContabil ?? item.data.slice(0, 10),
      },
    }
  })
}

/** Página do extrato no arquivo, com a mesma conta que o banco faz (C-11 a C-14, P-10). */
export function paginaDoExtratoEmMemoria(
  lidos: readonly LancamentoLido[],
  filtros: FiltrosExtratoCore,
  hojeContabil: string,
): PaginaExtratoCore {
  const { de, ate } = periodoDoExtrato(filtros.de, filtros.ate, hojeContabil)
  const ateVersao =
    filtros.ateVersao ?? lidos.reduce((maior, item) => Math.max(maior, item.versao), 0)
  const noCorte = lidos.filter((item) => item.versao <= ateVersao)
  const busca = filtros.q === undefined ? undefined : semAcento(filtros.q)
  const tipo = filtros.tipo === undefined ? undefined : semAcento(filtros.tipo)
  const filtrados = noCorte.filter(({ lancamento: l }) => {
    const absoluto = Math.abs(l.valor)
    return (
      l.dataContabil >= de &&
      l.dataContabil <= ate &&
      (!filtros.canais || filtros.canais.includes(l.canal)) &&
      (tipo === undefined || semAcento(l.tipo) === tipo) &&
      (filtros.movimento !== 'entradas' || l.valor > 0) &&
      (filtros.movimento !== 'saidas' || l.valor < 0) &&
      (filtros.minCentavos === undefined || absoluto >= filtros.minCentavos) &&
      (filtros.maxCentavos === undefined || absoluto <= filtros.maxCentavos) &&
      (!busca || semAcento(l.tipo).includes(busca) || semAcento(l.contraparte).includes(busca))
    )
  })
  const pagina = filtros.pagina ?? 1
  const tamanho = filtros.tamanho ?? TAMANHO_PADRAO_DO_EXTRATO
  // `noCorte` vem do mais novo para o mais antigo: o primeiro que cabe é o último do período.
  const saldoAte = (cabe: (data: string) => boolean) =>
    noCorte.find(({ lancamento: l }) => cabe(l.dataContabil))?.lancamento.saldoApos ?? 0
  return {
    itens: filtrados
      .slice((pagina - 1) * tamanho, pagina * tamanho)
      .map(({ lancamento }) => lancamento),
    total: filtrados.length,
    pagina,
    tamanho,
    de,
    ate,
    entradas: filtrados.reduce((soma, { lancamento: l }) => soma + Math.max(l.valor, 0), 0),
    saidas: filtrados.reduce((soma, { lancamento: l }) => soma + Math.max(-l.valor, 0), 0),
    saldoInicial: saldoAte((data) => data < de),
    saldoFinal: saldoAte((data) => data <= ate),
    ateVersao,
  }
}
