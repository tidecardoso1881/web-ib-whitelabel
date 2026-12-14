export const cobrancaPath = '/banco/cobranca'
export const emissaoPath = `${cobrancaPath}/emissao`
export const gestaoPath = `${cobrancaPath}/gestao`
export const boletoPath = (id: string) => `${gestaoPath}/${encodeURIComponent(id)}`
export const instrucoesPath = (ids: readonly string[]) =>
  `${cobrancaPath}/instrucoes?${new URLSearchParams({ boletos: ids.join(',') })}`
export const cobrancaExtraPath = (extra: 'planilha' | 'pagadores' | 'link-de-pagamento' | 'dda') =>
  `${cobrancaPath}/${extra}`
