import type { ConfiguracaoParceiroVersao } from '@ib/contratos/core-fundacao'

/**
 * Maior valor de um boleto (CB-05): o menor entre `cobranca.valorMaximoBoletoCentavos`, quando o
 * parceiro tem, e `limites.valorMaximoOperacaoCentavos` (R-20).
 */
export function limiteDoBoleto(dados: ConfiguracaoParceiroVersao['dados']): number {
  const doProduto = dados.cobranca.valorMaximoBoletoCentavos
  return doProduto === undefined
    ? dados.limites.valorMaximoOperacaoCentavos
    : Math.min(doProduto, dados.limites.valorMaximoOperacaoCentavos)
}
