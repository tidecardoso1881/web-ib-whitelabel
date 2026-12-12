import { aprovar, enfileirar, lerAprovacoes, reprovar } from '@/demo/aprovacoes'
import {
  aprovarEmLoteSchema,
  decisoesAprovacoesSchema,
  enfileirarAprovacaoSchema,
  listarAprovacoesSchema,
  paginaAprovacoesSchema,
  pendenciaSchema,
  reprovarAprovacoesSchema,
  type AprovacoesServico,
  type TipoPendencia,
} from '../contratos/aprovacoes'
import { executarSimulado, exigirConta, paginar } from './comum'

const dominio = 'aprovacoes'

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
