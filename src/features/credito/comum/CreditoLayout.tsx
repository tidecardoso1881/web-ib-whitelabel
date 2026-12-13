import type { ReactNode } from 'react'
import { AreaLayout } from '@/components/layout/AreaLayout'
import { creditoPath } from './routes'

interface CreditoLayoutProps {
  titulo: string
  children: ReactNode
}

export function CreditoLayout({ titulo, children }: CreditoLayoutProps) {
  const inicio = { label: 'Início', to: '/banco' }
  const crumbs =
    titulo === 'Crédito'
      ? [inicio, { label: titulo }]
      : [inicio, { label: 'Crédito', to: creditoPath }, { label: titulo }]
  return (
    <AreaLayout title={titulo} crumbs={crumbs}>
      {children}
    </AreaLayout>
  )
}
