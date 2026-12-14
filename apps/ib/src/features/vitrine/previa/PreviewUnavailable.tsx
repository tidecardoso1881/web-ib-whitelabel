import { Construction } from 'lucide-react'
import { useParams } from 'react-router'
import { PageHeader } from '@/components/navigation/PageHeader'
import { findArea } from '@/features/portal/areas'
import { PREVIEW_ONLY_NOTICE } from '@/lib/portalPreview'

export function PreviewUnavailable() {
  const { area, '*': rest } = useParams()
  const name = findArea(area)?.label ?? 'Prévia do portal'
  return (
    <section className="flex flex-1 flex-col gap-6">
      <PageHeader crumbs={[{ label: 'Início', to: '/banco' }, { label: name }]} title={name} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-surface text-brand-primary">
          <Construction aria-hidden className="size-8" />
        </span>
        <p className="text-body text-content-secondary">
          {rest ? PREVIEW_ONLY_NOTICE : 'No seu banco, esta área vem completa'}
        </p>
      </div>
    </section>
  )
}
