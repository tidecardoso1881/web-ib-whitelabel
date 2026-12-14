import type { ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { RecursoBloqueado } from '@ib/ui/feedback/RecursoBloqueado'
import { abrirContato } from '@/features/contato/abrirContato'
import { recursoDaRota, recursoPorId, type RecursoId } from './recursos'
import { useRecurso } from './useRecurso'

/** Liberado: mostra a rota. Bloqueado: mostra a tela "Disponível na versão completa". */
export function RecursoGuard({ id, children }: { id: RecursoId; children: ReactNode }) {
  const { liberado, recurso } = useRecurso(id)
  if (liberado) return <>{children}</>
  const pai = recurso.pai ? recursoPorId(recurso.pai) : undefined
  return (
    <RecursoBloqueado
      id={id}
      tituloRecurso={recurso.nome}
      crumbs={[
        { label: 'In?cio', to: '/banco' },
        ...(pai ? [{ label: pai.nome, to: pai.rota }] : []),
        { label: recurso.nome },
      ]}
      onContato={abrirContato}
    >
      {children}
    </RecursoBloqueado>
  )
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
