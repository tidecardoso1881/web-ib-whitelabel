import { lerLancamentos, registrarLancamento, saldoAtual } from '@/demo/lancamentos'
import { contaSchema } from '@ib/contratos/comum'
import {
  lancamentoSchema,
  listarLancamentosSchema,
  obterLancamentoSchema,
  paginaLancamentosSchema,
  registrarLancamentoSchema,
  saldoSchema,
  type Lancamento,
  type FiltrosLancamentos,
  type LancamentosServico,
} from '@ib/contratos/lancamentos'
import { ErroServico } from '../http'
import { executarSimulado, exigirConta, paginar } from './comum'

export function diaLocal(data: string) {
  if (data.length === 10) return data
  const instante = new Date(data)
  return [
    instante.getFullYear(),
    String(instante.getMonth() + 1).padStart(2, '0'),
    String(instante.getDate()).padStart(2, '0'),
  ].join('-')
}

const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR')

function temMovimento(item: Lancamento, movimento: FiltrosLancamentos['movimento']) {
  switch (movimento) {
    case 'tudo':
      return item.status !== 'cancelado'
    case 'entradas':
      return item.status === 'efetivado' && item.valor >= 0
    case 'saidas':
      return item.status === 'efetivado' && item.valor < 0
    case 'futuros':
      return item.status === 'futuro'
    default:
      return true
  }
}

function ordenarExtrato(a: Lancamento, b: Lancamento) {
  const futuros = Number(b.status === 'futuro') - Number(a.status === 'futuro')
  if (futuros) return futuros
  const instante = (data: string) =>
    new Date(data.length === 10 ? `${data}T00:00:00` : data).getTime()
  const ordem = instante(b.data) - instante(a.data)
  return a.status === 'futuro' ? -ordem : ordem
}

export const lancamentosSimulado: LancamentosServico = {
  listar: (entrada) =>
    executarSimulado(
      'lancamentos',
      listarLancamentosSchema,
      paginaLancamentosSchema,
      entrada,
      (filtros) => {
        const {
          conta,
          de,
          ate,
          canal,
          canais,
          tipo,
          status,
          movimento,
          min,
          max,
          q,
          incluirFuturosAposFim,
        } = filtros
        exigirConta(conta)
        const busca = q && normalizar(q)
        const itens = lerLancamentos(conta).filter((item) => {
          const dia = diaLocal(item.data)
          const valor = Math.abs(item.valor)
          return (
            (!de || dia >= de) &&
            (!ate || dia <= ate || (incluirFuturosAposFim && item.status === 'futuro')) &&
            (!canal || item.canal === canal) &&
            (!canais?.length || canais.includes(item.canal)) &&
            (!tipo || item.tipo === tipo) &&
            (!status || item.status === status) &&
            temMovimento(item, movimento) &&
            (min === undefined || valor >= min) &&
            (max === undefined || valor <= max) &&
            (!busca ||
              normalizar(item.tipo).includes(busca) ||
              normalizar(item.contraparte).includes(busca))
          )
        })
        if (movimento) itens.sort(ordenarExtrato)
        let entradas = 0
        let saidas = 0
        for (const { valor, status } of itens) {
          if (status === 'cancelado') continue
          const centavos = Math.round(valor * 100)
          entradas += Math.max(0, centavos)
          saidas += Math.max(0, -centavos)
        }
        return { ...paginar(itens, filtros), entradas: entradas / 100, saidas: saidas / 100 }
      },
    ),
  obter: (entrada) =>
    executarSimulado(
      'lancamentos',
      obterLancamentoSchema,
      lancamentoSchema,
      entrada,
      ({ conta, id }) => {
        exigirConta(conta)
        const item = lerLancamentos(conta).find((item) => item.id === id)
        if (!item) throw new ErroServico('nao-encontrado', 'Lançamento não encontrado.')
        return item
      },
    ),
  registrar: (entrada) =>
    executarSimulado(
      'lancamentos',
      registrarLancamentoSchema,
      lancamentoSchema,
      entrada,
      ({ conta, lancamento }) => {
        exigirConta(conta)
        return registrarLancamento(conta, lancamento)
      },
    ),
  saldo: (entrada) =>
    executarSimulado('lancamentos', contaSchema, saldoSchema, entrada, ({ conta }) => {
      exigirConta(conta)
      return { saldo: saldoAtual(conta) }
    }),
}
