const assinaturas = new Map<string, Set<() => void>>()

const dependentes: Record<string, string[]> = {
  pix: ['lancamentos', 'limites', 'contas', 'multicontas'],
  lancamentos: ['limites', 'contas', 'multicontas'],
  pagamentos: ['lancamentos', 'limites', 'contas', 'multicontas', 'aprovacoes'],
}

export function notificarMudanca(dominio?: string) {
  const dominios = dominio ? [dominio, ...(dependentes[dominio] ?? [])] : assinaturas.keys()
  for (const atual of dominios) assinaturas.get(atual)?.forEach((callback) => callback())
}

export function assinar(dominio: string, callback: () => void) {
  const callbacks = assinaturas.get(dominio) ?? new Set<() => void>()
  assinaturas.set(dominio, callbacks)
  callbacks.add(callback)
  return () => {
    callbacks.delete(callback)
    if (callbacks.size === 0) assinaturas.delete(dominio)
  }
}
