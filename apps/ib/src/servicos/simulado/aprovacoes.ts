import { aprovar, enfileirar, lerAprovacoes, reprovar } from '@/demo/aprovacoes'
import { saldoAtual } from '@/demo/lancamentos'
import {
  aprovarEmLoteSchema,
  decisoesAprovacoesSchema,
  enfileirarAprovacaoSchema,
  exemplosAprovacoesSchema,
  listarAprovacoesSchema,
  paginaAprovacoesSchema,
  pendenciaSchema,
  reprovarAprovacoesSchema,
  type AprovacoesServico,
  type ItemLoteAprovacao,
  type NovaPendencia,
  type TipoPendencia,
} from '@ib/contratos/aprovacoes'
import { contaSchema } from '@ib/contratos/comum'
import { ErroServico } from '../http'
import { executarSimulado, exigirConta, paginar } from './comum'
import { registrarExemploCredito, serializarCredito } from './credito'

const dominio = 'aprovacoes'
const diaBancario = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' })

function gerarExemplos(conta: string) {
  exigirConta(conta)
  const agora = new Date()
  const data = agora.toISOString()
  // Distribui parcelas em centavos e limita o total dos exemplos a 10% do saldo.
  const unidade = Math.min(2_500, Math.floor(saldoAtual(conta) / 10))
  if (unidade < 1) {
    throw new ErroServico('limite', 'Saldo insuficiente para gerar pendências de exemplo.')
  }

  const pagamentos = [
    ['Pix', 'Exemplo de Pix enviado', 'Ateliê Bosque de Papel', 8],
    ['TED', 'Exemplo de TED', 'Estúdio Riacho de Vidro', 12],
    ['Boleto', 'Exemplo de pagamento de boleto', 'Oficina Lua de Cobre', 10],
  ] as const
  const pendencias: NovaPendencia[] = pagamentos.map(([tipo, descricao, contraparte, partes]) => {
    const valor = (partes * unidade) / 100
    return {
      tipo,
      descricao,
      valor,
      lancamento: { data, canal: tipo, tipo: descricao, contraparte, valor: -valor },
    }
  })

  const idLote = `lote-${crypto.randomUUID()}`
  const origem = { modulo: 'lotes', id: idLote }
  const hoje = diaBancario.format(agora)
  const itens: ItemLoteAprovacao[] = (
    [
      { canal: 'TED', contraparte: 'Marcenaria Pinho de Bronze', documento: '12.345.678/0001-95' },
      { canal: 'Pix', contraparte: 'Papelaria Nuvem de Cedro', documento: '23.456.789/0001-95' },
      { canal: 'TEF', contraparte: 'Cerâmica Lago de Quartzo', documento: '34.567.890/0001-30' },
    ] as const
  ).map(({ canal, contraparte, documento }, indice) => ({
    numero: indice + 1,
    documento,
    canal,
    data: hoje,
    tipo: 'Pagamento por planilha',
    contraparte,
    valor: -((indice + 4) * unidade) / 100,
    origem,
  }))
  const valorLote = itens.reduce((total, item) => total - Math.round(item.valor * 100), 0) / 100
  pendencias.push({
    id: idLote,
    tipo: 'Lote',
    descricao: 'Exemplo de lote de transferências',
    valor: valorLote,
    itens,
    lancamento: {
      data,
      canal: 'TED',
      tipo: 'Transferência por planilha',
      contraparte: '3 pagamentos',
      valor: -valorLote,
      origem,
    },
  })
  pendencias.push(registrarExemploCredito(conta, (55 * unidade) / 100, agora))

  return pendencias.map((pendencia) =>
    enfileirar(conta, {
      ...pendencia,
      exemplo: true,
      criadaEm: data,
      criadaPor: 'Rafael Monte das Avelãs',
    }),
  )
}

export const aprovacoesSimulado: AprovacoesServico = {
  listar: (entrada) =>
    executarSimulado(
      dominio,
      listarAprovacoesSchema,
      paginaAprovacoesSchema,
      entrada,
      (filtros) => {
        const { conta, status, tipo } = filtros
        exigirConta(conta)
        const pendencias = lerAprovacoes(conta)
        const pendentesPorTipo: Partial<Record<TipoPendencia, number>> = {}
        for (const pendencia of pendencias) {
          if (pendencia.status === 'pendente') {
            pendentesPorTipo[pendencia.tipo] = (pendentesPorTipo[pendencia.tipo] ?? 0) + 1
          }
        }
        const itens = pendencias.filter(
          (pendencia) =>
            (!status || pendencia.status === status) && (!tipo || pendencia.tipo === tipo),
        )
        return { ...paginar(itens, filtros), pendentesPorTipo }
      },
    ),
  enfileirar: (entrada) =>
    executarSimulado(
      dominio,
      enfileirarAprovacaoSchema,
      pendenciaSchema,
      entrada,
      ({ conta, pendencia }) => {
        exigirConta(conta)
        return enfileirar(conta, pendencia)
      },
    ),
  gerarExemplos: (entrada) => {
    const gerar = () =>
      serializarCredito(entrada.conta, () =>
        executarSimulado(dominio, contaSchema, exemplosAprovacoesSchema, entrada, ({ conta }) =>
          gerarExemplos(conta),
        ),
      )
    return globalThis.navigator?.locks
      ? navigator.locks.request(`ib:aprovacoes:${entrada.conta}`, gerar)
      : gerar()
  },
  aprovarEmLote: (entrada) =>
    executarSimulado(
      dominio,
      aprovarEmLoteSchema,
      decisoesAprovacoesSchema,
      entrada,
      ({ conta, ids }) => {
        exigirConta(conta)
        return aprovar(conta, ids)
      },
    ),
  reprovar: (entrada) =>
    executarSimulado(
      dominio,
      reprovarAprovacoesSchema,
      decisoesAprovacoesSchema,
      entrada,
      ({ conta, ids, motivo }) => {
        exigirConta(conta)
        return reprovar(conta, ids, motivo)
      },
    ),
}
