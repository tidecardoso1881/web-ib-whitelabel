import { randomUUID } from 'node:crypto'
import type { LancamentoCore, OperacaoCore, TipoOperacaoCore } from '@ib/contratos/core-contas'
import { somar } from './dinheiro.ts'
import { ErroCore } from './erro.ts'
import type { ContaArquivo, Estado, OperacaoArquivo } from './estado.ts'
import { hoje } from './semente.ts'

// Razão: roteiro de lançamento com partidas dobradas (SDD-00, 3.3, 5 e 6.1). Trabalha sobre o
// estado em memória; quem chama grava o arquivo só se tudo passar (R-16).

export interface Partida {
  conta: ContaArquivo
  /** Positivo = crédito, negativo = débito. */
  valor: number
  canal: LancamentoCore['canal']
  tipo: string
  contraparte: string
  descricao: string
}

export interface Efetivacao {
  parceiro: string
  tipo: TipoOperacaoCore
  modulo: string
  estornoDe?: string
  origem?: LancamentoCore['origem']
  ator: string
  canal?: 'web' | 'app' | null
  requisicao: string
  pedido: unknown
  partidas: Partida[]
  agora: Date
  /** Id da operação; o comprovante da transferência usa o mesmo. */
  id?: string
}

/** Projeta a operação com os lançamentos, na ordem em que foram lançados. */
export function operacaoCompleta(estado: Estado, operacao: OperacaoArquivo): OperacaoCore {
  const lancamentos = estado.lancamentos.filter((item) => item.operacao === operacao.id)
  return {
    id: operacao.id,
    tipo: operacao.tipo,
    estornoDe: operacao.estornoDe,
    dataContabil: operacao.dataContabil,
    efetivadaEm: operacao.efetivadaEm,
    lancamentos: lancamentos.toReversed(),
  }
}

export function efetivar(estado: Estado, efetivacao: Efetivacao): OperacaoCore {
  const { partidas, agora } = efetivacao
  // R-08: a soma da operação é zero.
  if (partidas.reduce((soma, item) => soma + item.valor, 0) !== 0)
    throw new Error('Operação desbalanceada.')
  const dataContabil = hoje(agora)
  const id = efetivacao.id ?? randomUUID()
  const lancamentos: LancamentoCore[] = []
  for (const partida of partidas) {
    const { conta } = partida
    if (conta.situacao !== 'ativa') throw new ErroCore('conta_indisponivel') // R-12
    const saldo = somar(conta.saldo, partida.valor) // R-02
    const interna = conta.id.startsWith('interna:')
    if (!interna && saldo < 0) throw new ErroCore('saldo_insuficiente') // R-09
    conta.saldo = saldo
    conta.versao += 1
    lancamentos.push({
      id: randomUUID(),
      conta: conta.id,
      data: dataContabil,
      canal: partida.canal,
      tipo: partida.tipo,
      contraparte: partida.contraparte,
      descricao: partida.descricao,
      valor: partida.valor,
      status: 'efetivado',
      ...(efetivacao.origem && { origem: efetivacao.origem }),
      operacao: id,
      saldoApos: saldo, // R-06
      dataContabil,
    })
  }
  estado.lancamentos.unshift(...lancamentos.toReversed())
  const registro: OperacaoArquivo = {
    id,
    tipo: efetivacao.tipo,
    estornoDe: efetivacao.estornoDe ?? null,
    dataContabil,
    efetivadaEm: agora.toISOString(),
    parceiro: efetivacao.parceiro,
    modulo: efetivacao.modulo,
    ator: efetivacao.ator,
    canal: efetivacao.canal ?? null,
    requisicao: efetivacao.requisicao,
    pedido: efetivacao.pedido,
  }
  estado.operacoes.push(registro)
  return { ...registro, lancamentos }
}

/** Estorno (R-05, R-10): operação nova com os mesmos lançamentos e sinais trocados. */
export function estornar(
  estado: Estado,
  parceiro: string,
  operacaoId: string,
  motivo: string,
  contexto: Pick<Efetivacao, 'ator' | 'canal' | 'requisicao' | 'agora'>,
): OperacaoCore {
  const original = estado.operacoes.find(
    (item) => item.id === operacaoId && item.parceiro === parceiro,
  )
  if (!original) throw new ErroCore('operacao_inexistente')
  if (estado.operacoes.some((item) => item.estornoDe === original.id && item.parceiro === parceiro))
    throw new ErroCore('ja_estornada')
  if (!['transferencia', 'ajuste', 'compensacao_boleto'].includes(original.tipo))
    throw new ErroCore('estorno_invalido')
  const todas = [...estado.contas, ...estado.internas]
  const partidas = estado.lancamentos
    .filter((item) => item.operacao === original.id)
    .toReversed()
    .map<Partida>((item) => {
      const conta = todas.find(
        (candidata) => candidata.id === item.conta && candidata.parceiro === parceiro,
      )
      if (!conta) throw new Error('Conta do lançamento ausente.')
      return {
        conta,
        valor: -item.valor,
        canal: item.canal,
        tipo: 'Estorno · ' + item.tipo,
        contraparte: item.contraparte,
        descricao: motivo,
      }
    })
  if (partidas.length < 2) throw new ErroCore('estorno_invalido')
  return efetivar(estado, {
    ...contexto,
    parceiro,
    tipo: 'estorno',
    modulo: 'retaguarda',
    estornoDe: original.id,
    pedido: { operacao: original.id, motivo },
    partidas,
  })
}
