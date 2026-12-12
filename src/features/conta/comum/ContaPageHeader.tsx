import type { ReactNode } from 'react'
import { PageHeader } from '@/components/navigation/PageHeader'

/** Cabeçalho das telas da área do usuário: trilha "Início › Minha conta › <tela>". */
export function ContaPageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
}) {
  return (
    <PageHeader
      title={title}
      subtitle={subtitle}
      actions={actions}
      crumbs={[
        { label: 'Início', to: '/banco' },
        { label: 'Minha conta', to: '/banco/conta' },
        { label: title },
      ]}
    />
  )
}
