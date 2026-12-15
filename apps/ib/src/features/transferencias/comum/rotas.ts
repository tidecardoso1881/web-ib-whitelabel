export const transferenciasPath = '/banco/transferencias'

export const transferenciasArea = {
  label: 'Transferências e pagamentos',
  to: transferenciasPath,
}

export function transferenciaPath(
  pagina: 'ted' | 'tef' | 'favorecidos' | 'pagar' | 'planilha',
  favorecidoId?: string,
) {
  const caminho = `${transferenciasPath}/${pagina}`
  if (!favorecidoId) return caminho
  return `${caminho}?${new URLSearchParams({ favorecido: favorecidoId })}`
}

export function comprovanteTransferenciaPath(id: string) {
  return `/banco/comprovante/${encodeURIComponent(id)}`
}
