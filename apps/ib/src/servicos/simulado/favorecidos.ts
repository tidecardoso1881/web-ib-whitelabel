import { lerFavorecidos, removerFavorecido, salvarFavorecido } from '@/demo/favorecidos'
import {
  favorecidoSchema,
  listarFavorecidosSchema,
  paginaFavorecidosSchema,
  remocaoFavorecidoSchema,
  removerFavorecidoSchema,
  salvarFavorecidoSchema,
  type FavorecidosServico,
} from '@ib/contratos/favorecidos'
import { executarSimulado, exigirConta, paginar } from './comum'

const dominio = 'favorecidos'

export const favorecidosSimulado: FavorecidosServico = {
  listar: (entrada) =>
    executarSimulado(
      dominio,
      listarFavorecidosSchema,
      paginaFavorecidosSchema,
      entrada,
      (filtros) => {
        exigirConta(filtros.conta)
        return paginar(lerFavorecidos(filtros.conta), filtros)
      },
    ),
  salvar: (entrada) =>
    executarSimulado(
      dominio,
      salvarFavorecidoSchema,
      favorecidoSchema,
      entrada,
      ({ conta, favorecido }) => {
        exigirConta(conta)
        return salvarFavorecido(conta, favorecido)
      },
    ),
  remover: (entrada) =>
    executarSimulado(
      dominio,
      removerFavorecidoSchema,
      remocaoFavorecidoSchema,
      entrada,
      ({ conta, id }) => {
        exigirConta(conta)
        return { removido: removerFavorecido(conta, id) }
      },
    ),
}
