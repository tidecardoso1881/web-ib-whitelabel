import { lerLancamentos, registrarLancamento, saldoAtual } from '@/demo/lancamentos'
import { contaSchema } from '../contratos/comum'
import {
  lancamentoSchema,
  listarLancamentosSchema,
  obterLancamentoSchema,
  paginaLancamentosSchema,
  registrarLancamentoSchema,
  saldoSchema,
  type LancamentosServico,
} from '../contratos/lancamentos'
import { ErroServico } from '../http'
import { executarSimulado, exigirConta, paginar } from './comum'

function diaLocal(data: string) {
  if (data.length === 10) return data
  const instante = new Date(data)
  return [
    instante.getFullYear(),
    String(instante.getMonth() + 1).padStart(2, '0'),
    String(instante.getDate()).padStart(2, '0'),
  ].join('-')
}

export const lancamentosSimulado: LancamentosServico = {
  listar: (entrada) =>
    executarSimulado(
      'lancamentos',
      listarLancamentosSchema,
      paginaLancamentosSchema,
      entrada,
      (filtros) => {
        const { conta, de, ate, canal, tipo, status } = filtros
        exigirConta(conta)
        const itens = lerLancamentos(conta).filter((item) => {
          const dia = diaLocal(item.data)
          return (
            (!de || dia >= de) &&
            (!ate || dia <= ate) &&
            (!canal || item.canal === canal) &&
            (!tipo || item.tipo === tipo) &&
            (!status || item.status === status)
          )
        })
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
