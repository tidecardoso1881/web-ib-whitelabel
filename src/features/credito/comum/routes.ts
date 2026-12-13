import type { ProdutoCredito } from '@/servicos/contratos/credito'

export const creditoPath = '/banco/credito'
export const simulacaoPath = (produto: ProdutoCredito) => `${creditoPath}/simulacao/${produto}`
export const contratacaoPath = (simulacaoId: string) =>
  `${creditoPath}/contratacao/${encodeURIComponent(simulacaoId)}`
export const assinaturasPath = (contratoId: string) =>
  `${creditoPath}/contratacao/assinaturas/${encodeURIComponent(contratoId)}`
export const contratosPath = () => `${creditoPath}/contratos`
export const contratoPath = (contratoId: string) =>
  `${contratosPath()}/${encodeURIComponent(contratoId)}`
