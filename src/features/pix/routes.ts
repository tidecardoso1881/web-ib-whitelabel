/**
 * Endereços do Pix (E6). Use sempre estas funções nos links, nunca o texto solto:
 * se um endereço mudar, muda só aqui.
 */
export const PIX_BASE = '/banco/pix'

export type PixFeature = 'pagar' | 'ler-qr' | 'cobrar' | 'chaves' | 'agendado'

export const PIX_FEATURES: Record<PixFeature, { title: string; path: string }> = {
  pagar: { title: 'Pagar com Pix', path: `${PIX_BASE}/pagar` },
  'ler-qr': { title: 'Ler QR Code', path: `${PIX_BASE}/ler-qr` },
  cobrar: { title: 'Cobrar com QR Code', path: `${PIX_BASE}/cobrar` },
  chaves: { title: 'Minhas chaves', path: `${PIX_BASE}/chaves` },
  agendado: { title: 'Pix agendado', path: `${PIX_BASE}/agendado` },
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

/** Áreas de fora do Pix que a tela inicial cita. Viram rotas reais quando os épicos chegarem. */
export const OUTRAS_AREAS = {
  extratoPix: '/banco/em-breve/extrato',
  limites: '/banco/em-breve/limites',
  aprovacoes: '/banco/em-breve/aprovacoes',
}
