import { ajustarLimite, cabeNoLimite, lerLimites } from '@/demo/limites'
import {
  ajustarLimiteSchema,
  limitePessoaSchema,
  limitesSchema,
  listarLimitesSchema,
  verificacaoLimiteSchema,
  verificarLimiteSchema,
  type LimitesServico,
} from '../contratos/limites'
import { ErroServico } from '../http'
import { executarSimulado, exigirConta } from './comum'

const dominio = 'limites'

export const limitesSimulado: LimitesServico = {
  listar: (entrada) =>
    executarSimulado(dominio, listarLimitesSchema, limitesSchema, entrada, ({ conta }) => {
      exigirConta(conta)
      const limites = lerLimites(conta)
      if (!limites) throw new ErroServico('indisponivel', 'Não foi possível consultar os limites.')
      return limites
    }),
  ajustar: (entrada) =>
    executarSimulado(
      dominio,
      ajustarLimiteSchema,
      limitePessoaSchema,
      entrada,
      ({ conta, tipo, total, pessoa }) => {
        exigirConta(conta)
        const limite = ajustarLimite(conta, tipo, total, pessoa)
        if (!limite) throw new ErroServico('indisponivel', 'Não foi possível ajustar o limite.')
        return limite
      },
    ),
  verificar: (entrada) =>
    executarSimulado(
      dominio,
      verificarLimiteSchema,
      verificacaoLimiteSchema,
      entrada,
      ({ conta, tipo, valor, pessoa }) => {
        exigirConta(conta)
        return { permitido: cabeNoLimite(conta, tipo, valor, pessoa) }
      },
    ),
}
