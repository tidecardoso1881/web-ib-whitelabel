import { isPortalPreview } from '@/lib/portalPreview'
import { recursoDaRota, recursoPorId, type Recurso, type RecursoId } from './recursos'
import { lerBloqueados, useBloqueados } from './recursosStore'

/** O recurso está bloqueado por si ou porque o pai (ou o pai do pai) está. */
export function recursoLiberado(
  id: RecursoId,
  bloqueados: readonly RecursoId[] = lerBloqueados(),
): boolean {
  // A prévia tem o próprio recorte de telas. O admin controla seu acesso pelo recurso da vitrine.
  if (isPortalPreview && id !== 'vitrine.previa-portal') return true
  let atual: Recurso | undefined = recursoPorId(id)
  while (atual) {
    if (bloqueados.includes(atual.id)) return false
    atual = atual.pai ? recursoPorId(atual.pai) : undefined
  }
  return true
}

/** Único jeito das telas saberem se um recurso está liberado na demonstração. */
export function useRecurso(id: RecursoId): { liberado: boolean; recurso: Recurso } {
  const bloqueados = useBloqueados()
  return { liberado: recursoLiberado(id, bloqueados), recurso: recursoPorId(id) }
}

/** Para quem só tem o endereço (atalhos, menus): vale o recurso dono desse endereço. */
export function rotaLiberada(caminho: string, bloqueados: readonly RecursoId[]): boolean {
  const dono = recursoDaRota(caminho)
  return !dono || recursoLiberado(dono.id, bloqueados)
}

export function useRotaLiberada(caminho: string): boolean {
  return rotaLiberada(caminho, useBloqueados())
}
