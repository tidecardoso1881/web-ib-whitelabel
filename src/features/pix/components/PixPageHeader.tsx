import type { ReactNode } from 'react'
import { PageHeader, type Crumb } from '@/components/navigation/PageHeader'
import { PIX_BASE } from '../routes'

export type { Crumb }

/**
 * Cabeçalho das telas do Pix: usa o PageHeader padrão do banco com a trilha
 * "Início › Pix › tela". Mantém a mesma API para as telas do Pix não mudarem.
 */
export function PixPageHeader({
  title,
  description,
  actions,
  crumbs,
}: {
  title: string
  description?: ReactNode
  /** Botões à direita do título. */
  actions?: ReactNode
  /** Trilha antes do título. Padrão: Início › Pix (as telas internas não precisam passar). */
  crumbs?: Crumb[]
}) {
  const trail: Crumb[] = [
    ...(crumbs ?? [
      { label: 'Início', to: '/banco' },
      ...(title === 'Pix' ? [] : [{ label: 'Pix', to: PIX_BASE }]),
    ]),
    { label: title },
  ]
  return <PageHeader title={title} subtitle={description} actions={actions} crumbs={trail} />
}
