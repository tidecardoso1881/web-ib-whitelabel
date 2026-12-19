import {
  lancamentoSchema,
  paginaLancamentosSchema,
  saldoSchema,
  type LancamentosServico,
} from '@ib/contratos/lancamentos'
import { lancamentosSimulado } from '../simulado/lancamentos'
import { chamar } from './bff'
import { rotaConta } from './contas'

export const lancamentosApi: Partial<LancamentosServico> = {
  async listar(entrada) {
    const { conta, ...filtros } = entrada
    const consulta = new URLSearchParams()
    for (const [chave, valor] of Object.entries(filtros)) {
      if (valor === undefined) continue
      for (const item of Array.isArray(valor) ? valor : [valor])
        consulta.append(chave, String(item))
    }
    return chamar(rotaConta(conta) + '/lancamentos?' + consulta, paginaLancamentosSchema, () =>
      lancamentosSimulado.listar(entrada),
    )
  },
  async obter(entrada) {
    return chamar(
      rotaConta(entrada.conta) + '/lancamentos/' + encodeURIComponent(entrada.id),
      lancamentoSchema,
      () => lancamentosSimulado.obter(entrada),
    )
  },
  async saldo(entrada) {
    return chamar(rotaConta(entrada.conta) + '/saldo', saldoSchema, () =>
      lancamentosSimulado.saldo(entrada),
    )
  },
}
