/**
 * Endereços do Pix (E6). Use sempre estas funções nos links, nunca o texto solto:
 * se um endereço mudar, muda só aqui.
 */
export const PIX_BASE = '/banco/pix'

export type PixFeature = 'pagar' | 'ler-qr' | 'cobrar' | 'chaves' | 'agendado' | 'extrato'

export const PIX_FEATURES: Record<PixFeature, { title: string; path: string }> = {
  pagar: { title: 'Pagar com Pix', path: `${PIX_BASE}/pagar` },
  'ler-qr': { title: 'Ler QR Code', path: `${PIX_BASE}/ler-qr` },
  cobrar: { title: 'Cobrar com QR Code', path: `${PIX_BASE}/cobrar` },
  chaves: { title: 'Minhas chaves', path: `${PIX_BASE}/chaves` },
  agendado: { title: 'Pix agendado', path: `${PIX_BASE}/agendado` },
  extrato: { title: 'Extrato Pix', path: `${PIX_BASE}/extrato` },
}

/**
 * Atalhos do protótipo que não têm feature nesta rodada: já têm endereço dentro do Pix
 * e mostram "Em breve".
 */
export type PixExtra = 'automatico' | 'planilha' | 'favorecidos'

export const PIX_EXTRAS: Record<PixExtra, { title: string; path: string }> = {
  // Pix Automático do Bacen (débito autorizado ao recebedor). Não é o Pix agendado.
  automatico: { title: 'Pix automático', path: `${PIX_BASE}/automatico` },
  planilha: { title: 'Enviar por planilha', path: `${PIX_BASE}/planilha` },
  favorecidos: { title: 'Favorecidos cadastrados', path: `${PIX_BASE}/favorecidos` },
}

/** Como chegar em Pagar já no jeito certo: por chave, agência e conta, ou copia e cola. */
export type PagarModo = 'chave' | 'agencia' | 'copia-e-cola'

export function pagarPath(opts: { modo?: PagarModo; contato?: string; codigo?: string } = {}) {
  const q = new URLSearchParams()
  if (opts.modo) q.set('modo', opts.modo)
  if (opts.contato) q.set('contato', opts.contato)
  if (opts.codigo) q.set('codigo', opts.codigo)
  const s = q.toString()
  return s ? `${PIX_FEATURES.pagar.path}?${s}` : PIX_FEATURES.pagar.path
}

export const DEVOLVER_PIX_ROUTE = 'devolver/:id'

export function devolverPixPath(id: string) {
  return `${PIX_BASE}/devolver/${encodeURIComponent(id)}`
}

/** Destinos dos atalhos usados na tela inicial do Pix. */
export const OUTRAS_AREAS = {
  extratoPix: PIX_FEATURES.extrato.path,
  limites: '/banco/limites',
  aprovacoes: '/banco/aprovacoes',
}
