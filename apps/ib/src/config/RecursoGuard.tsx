import type { ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { RecursoBloqueado } from '@/components/feedback/RecursoBloqueado'
import { recursoDaRota, type RecursoId } from './recursos'
import { useRecurso } from './useRecurso'

/** Liberado: mostra a rota. Bloqueado: mostra a tela "Disponível na versão completa". */
export function RecursoGuard({ id, children }: { id: RecursoId; children: ReactNode }) {
  const { liberado } = useRecurso(id)
  return liberado ? <>{children}</> : <RecursoBloqueado id={id}>{children}</RecursoBloqueado>
}

/**
 * Guarda de rota do portal: descobre o recurso pelo endereço (o mais específico) e aplica o
 * RecursoGuard. Cobre também as rotas filhas e quem abre o endereço direto. Endereços sem
 * recurso (ex.: administração, comprovante) passam direto.
 */
export function RecursoPorRota() {
  const { pathname } = useLocation()
  const recurso = recursoDaRota(pathname)
  if (!recurso) return <Outlet />
  return (
    <RecursoGuard id={recurso.id}>
      <Outlet />
    </RecursoGuard>
  )
}
