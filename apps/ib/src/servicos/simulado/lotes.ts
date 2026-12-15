import { z } from 'zod'
import { enfileirar, lerAprovacoes } from '@/demo/aprovacoes'
import type { Pendencia } from '@ib/contratos/aprovacoes'
import { contaSchema } from '@ib/contratos/comum'
import {
  enviarLoteSchema,
  loteSchema,
  type Lote,
  type LotesServico,
  type RetornoLinhaLote,
} from '@ib/contratos/lotes'
import { ErroServico } from '../http'
import { executarSimulado, exigirConta } from './comum'

const dominio = 'lotes'
const diaBancario = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' })
const listaSchema = z.array(loteSchema)
const situacoes = {
  pendente: 'aguardando-aprovacao',
  aprovada: 'processado',
  reprovada: 'reprovado',
} as const satisfies Record<Pendencia['status'], Lote['situacao']>

function projetar({
  pendencia,
  itens,
}: {
  pendencia: Pendencia
  itens: NonNullable<Pendencia['itens']>
}): Lote {
  const situacao = situacoes[pendencia.status]
  const dataDecisao = pendencia.decididaEm && diaBancario.format(new Date(pendencia.decididaEm))
  const linhas = itens.map(({ numero, contraparte, canal, data, valor }): RetornoLinhaLote => ({
    numero,
    nome: contraparte,
    tipo: canal,
    data,
    valor: -valor,
    situacao:
      situacao === 'processado'
        ? dataDecisao && data > dataDecisao
          ? 'agendado'
          : 'efetivado'
        : situacao,
  }))
  return {
    id: pendencia.id,
    nomeArquivo: pendencia.descricao,
    enviadoEm: pendencia.criadaEm,
    valorTotal: pendencia.valor,
    situacao,
    linhas,
    motivoReprovacao: pendencia.motivo,
  }
}

function listar(conta: string) {
  exigirConta(conta)
  return lerAprovacoes(conta)
    .flatMap((pendencia) =>
      pendencia.lancamento.origem?.modulo === dominio && pendencia.itens
        ? [projetar({ pendencia, itens: pendencia.itens })]
        : [],
    )
    .sort((a, b) => b.enviadoEm.localeCompare(a.enviadoEm))
}

function enviar({ conta, solicitacaoId, nomeArquivo, linhas }: z.infer<typeof enviarLoteSchema>) {
  exigirConta(conta)
  const id = `lote-${solicitacaoId}`
  const anterior = lerAprovacoes(conta).find((p) => p.id === id)
  if (anterior?.itens && anterior.lancamento.origem?.modulo === dominio) {
    return projetar({ pendencia: anterior, itens: anterior.itens })
  }
  if (anterior) throw new ErroServico('validacao', 'Já existe uma operação com este identificador.')

  const agora = new Date()
  const hoje = diaBancario.format(agora)
  if (linhas.some(({ data }) => data < hoje)) {
    throw new ErroServico('validacao', 'Revise as linhas com data anterior a hoje.')
  }
  const total =
    linhas.reduce((centavos, linha) => centavos + Math.round(linha.valor * 100), 0) / 100
  const origem = { modulo: dominio, id }
  const itens = linhas.map(({ numero, documento, nome, tipo, data, valor, descricao }) => ({
    numero,
    documento,
    data,
    canal: tipo,
    tipo: descricao,
    contraparte: nome,
    valor: -valor,
    origem,
  }))
  const pendencia = enfileirar(conta, {
    id,
    tipo: 'Lote',
    descricao: nomeArquivo,
    valor: total,
    criadaEm: agora.toISOString(),
    itens,
    lancamento: {
      data: agora.toISOString(),
      canal: itens[0].canal,
      tipo: 'Transferência por planilha',
      contraparte: `${linhas.length} pagamentos`,
      valor: -total,
      origem,
    },
  })
  return projetar({ pendencia, itens })
}

export const lotesSimulado: LotesServico = {
  listar: (entrada) =>
    executarSimulado(dominio, contaSchema, listaSchema, entrada, ({ conta }) => listar(conta)),
  enviar: (entrada) => {
    const registrar = () => executarSimulado(dominio, enviarLoteSchema, loteSchema, entrada, enviar)
    return globalThis.navigator?.locks
      ? navigator.locks.request(`ib:aprovacoes:${entrada.conta}`, registrar)
      : registrar()
  },
}
