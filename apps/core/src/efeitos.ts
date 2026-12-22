import { randomUUID } from 'node:crypto'
import {
  comprovanteCoreSchema,
  lancamentoCoreSchema,
  type AjusteCore,
  type OperacaoCore,
  type TransferenciaCore,
} from '@ib/contratos/core-contas'
import { boletoCoreSchema, type BoletoCore } from '@ib/contratos/core-boletos'
import {
  configuracaoParceiroVersaoSchema,
  type EstornoCore,
  type NovaConfiguracaoParceiro,
} from '@ib/contratos/core-fundacao'
import { ErroCore } from './erro.ts'
import { buscarConta, buscarInterna, configuracaoVigente, type Estado } from './estado.ts'
import { jsonCanonico } from './idempotencia.ts'
import { efetivar, estornar, operacaoCompleta } from './razao.ts'
import type { Contexto } from './repositorio.ts'

// Regras de cada escrita (SDD-00, seção 5), sobre o estado em memória. As duas implementações do
// repositório (arquivo e Postgres) rodam estas mesmas funções: o arquivo sobre o estado inteiro, o
// Postgres sobre o recorte lido com as contas travadas. Assim as regras não divergem.

export interface Efeito<T> {
  corpo: T
  operacao?: string
  /** Sem `acao`, nada vai para a trilha (ex.: compensar boleto já compensado). */
  acao?: string
  antes?: unknown
  depois?: unknown
}

export interface Cenario {
  parceiro: string
  contexto: Contexto
  estado: Estado
  instante: Date
}

/** Resumo da operação para a trilha: só ids e valores (R-15). */
export function resumoDaOperacao(operacao: ReturnType<typeof operacaoCompleta>) {
  return {
    tipo: operacao.tipo,
    lancamentos: operacao.lancamentos.map((item) => ({ conta: item.conta, valor: item.valor })),
  }
}

export function efeitoTransferir(
  { parceiro, contexto, estado, instante }: Cenario,
  transferencia: TransferenciaCore,
  corpo: Omit<TransferenciaCore, 'idempotencia'>,
) {
  const configuracao = configuracaoVigente(estado, parceiro)
  if (!configuracao) throw new ErroCore('parceiro_indisponivel')
  if (!configuracao.dados.produtos.includes('transferencias'))
    throw new ErroCore('produto_indisponivel') // R-19
  if (transferencia.valorCentavos > configuracao.dados.limites.valorMaximoOperacaoCentavos)
    throw new ErroCore('valor_acima_do_limite') // R-20
  const origem = buscarConta(estado, parceiro, transferencia.origem)
  const destino = buscarConta(estado, parceiro, transferencia.destino)
  const id = randomUUID()
  const operacao = efetivar(estado, {
    parceiro,
    id,
    tipo: 'transferencia',
    modulo: 'transferencias',
    origem: { modulo: 'transferencias', id },
    ator: contexto.ator,
    canal: contexto.canal,
    requisicao: contexto.requisicao,
    pedido: corpo,
    agora: instante,
    partidas: [
      {
        conta: origem,
        valor: -transferencia.valorCentavos,
        canal: 'TEF',
        tipo: 'TEF enviada',
        contraparte: destino.titular,
        descricao: transferencia.descricao,
      },
      {
        conta: destino,
        valor: transferencia.valorCentavos,
        canal: 'TEF',
        tipo: 'TEF recebida',
        contraparte: origem.titular,
        descricao: transferencia.descricao,
      },
    ],
  })
  return {
    corpo: comprovanteCoreSchema.parse({
      id,
      transferencia: { ...corpo, ...(contexto.chave && { idempotencia: contexto.chave }) },
      operacao,
    }),
    operacao: id,
    acao: 'operacao.efetivar',
    depois: resumoDaOperacao(operacao),
  } satisfies Efeito<unknown>
}

export function efeitoAjustar(
  { parceiro, contexto, estado, instante }: Cenario,
  ajuste: AjusteCore,
) {
  const conta = buscarConta(estado, parceiro, ajuste.conta)
  const credito = ajuste.tipo === 'credito'
  const valor = credito ? ajuste.valorCentavos : -ajuste.valorCentavos
  const operacao = efetivar(estado, {
    parceiro,
    tipo: 'ajuste',
    modulo: 'retaguarda',
    ator: contexto.ator,
    canal: contexto.canal,
    requisicao: contexto.requisicao,
    pedido: ajuste,
    agora: instante,
    partidas: [
      {
        conta,
        valor,
        canal: 'Crédito',
        tipo: credito ? 'Ajuste a crédito' : 'Ajuste a débito',
        contraparte: 'Administração',
        descricao: ajuste.motivo,
      },
      {
        conta: buscarInterna(estado, parceiro, 'ajustes'),
        valor: -valor,
        canal: 'Crédito',
        tipo: 'Ajuste · contrapartida',
        contraparte: conta.titular,
        descricao: ajuste.motivo,
      },
    ],
  })
  return {
    corpo: lancamentoCoreSchema.parse(operacao.lancamentos[0]),
    operacao: operacao.id,
    acao: 'operacao.efetivar',
    depois: resumoDaOperacao(operacao),
  } satisfies Efeito<unknown>
}

export function efeitoCompensar(
  { parceiro, contexto, estado, instante }: Cenario,
  id: string,
): Efeito<BoletoCore> {
  const boleto = estado.boletos.find((item) => item.id === id)
  const conta = estado.contas.find(
    (item) => item.id === boleto?.conta && item.parceiro === parceiro,
  )
  if (!boleto || !conta) throw new ErroCore('boleto_inexistente')
  if (boleto.status === 'cancelado') throw new ErroCore('boleto_cancelado')
  if (boleto.status === 'compensado') return { corpo: boletoCoreSchema.parse(boleto) }
  const operacao = efetivar(estado, {
    parceiro,
    tipo: 'compensacao_boleto',
    modulo: 'cobranca',
    origem: { modulo: 'cobranca', id },
    ator: contexto.ator,
    canal: contexto.canal,
    requisicao: contexto.requisicao,
    pedido: { boleto: id },
    agora: instante,
    partidas: [
      {
        conta,
        valor: boleto.valorCentavos,
        canal: 'Cobrança',
        tipo: 'Boleto compensado',
        contraparte: boleto.pagador,
        descricao: 'Boleto ' + boleto.nossoNumero,
      },
      {
        conta: buscarInterna(estado, parceiro, 'cobranca'),
        valor: -boleto.valorCentavos,
        canal: 'Cobrança',
        tipo: 'Boleto compensado · contrapartida',
        contraparte: boleto.pagador,
        descricao: 'Boleto ' + boleto.nossoNumero,
      },
    ],
  })
  boleto.status = 'compensado'
  return {
    corpo: boletoCoreSchema.parse(boleto),
    operacao: operacao.id,
    acao: 'operacao.efetivar',
    depois: resumoDaOperacao(operacao),
  }
}

export function efeitoEstornar(
  { parceiro, contexto, estado, instante }: Cenario,
  estorno: EstornoCore,
): Efeito<OperacaoCore> {
  const operacao = estornar(estado, parceiro, estorno.operacao, estorno.motivo, {
    ator: contexto.ator,
    canal: contexto.canal,
    requisicao: contexto.requisicao,
    agora: instante,
  })
  return {
    corpo: operacao,
    operacao: operacao.id,
    acao: 'operacao.estornar',
    depois: { estornoDe: estorno.operacao, ...resumoDaOperacao(operacao) },
  }
}

export function efeitoConfiguracao(
  { parceiro, contexto, estado, instante }: Cenario,
  nova: NovaConfiguracaoParceiro,
) {
  const vigente = configuracaoVigente(estado, parceiro)
  if ((vigente?.versao ?? 0) !== nova.versaoAtual) throw new ErroCore('conflito_versao')
  const versao = configuracaoParceiroVersaoSchema.parse({
    parceiro,
    versao: nova.versaoAtual + 1,
    dados: nova.dados,
    criadoEm: instante.toISOString(),
    criadoPor: contexto.ator,
  })
  estado.configuracoes.push(versao)
  // Só os campos que mudaram (ADR-001, 1.4).
  const antes: Record<string, unknown> = {}
  const depois: Record<string, unknown> = {}
  for (const [campo, valor] of Object.entries(versao.dados)) {
    const anterior = vigente?.dados[campo as keyof typeof vigente.dados]
    if (jsonCanonico(anterior) === jsonCanonico(valor)) continue
    antes[campo] = anterior ?? null
    depois[campo] = valor
  }
  return {
    corpo: versao,
    acao: 'parceiro.configuracao.alterar',
    antes: { versao: vigente?.versao ?? 0, ...antes },
    depois: { versao: versao.versao, ...depois },
  } satisfies Efeito<unknown>
}
