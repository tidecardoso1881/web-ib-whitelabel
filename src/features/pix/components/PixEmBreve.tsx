import { Construction } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/feedback/EmptyState'
import { PIX_BASE, PIX_EXTRAS, PIX_FEATURES, type PixExtra, type PixFeature } from '../routes'
import { PixPageHeader } from './PixPageHeader'

/**
 * Tela do Pix ainda em construção: cabeçalho certo e um aviso, sem erro.
 * Cada agente troca o stub da sua feature pela tela de verdade.
 */
export function PixEmBreve({ feature }: { feature: PixFeature | PixExtra }) {
  const { title } =
    feature in PIX_FEATURES ? PIX_FEATURES[feature as PixFeature] : PIX_EXTRAS[feature as PixExtra]
  return (
    <div className="flex flex-col gap-6">
      <PixPageHeader title={title} />
      <div className="rounded-lg bg-surface shadow-card">
        <EmptyState
          title="Em breve nesta demonstração"
          action={
            <Link
              to={PIX_BASE}
              className="text-label text-brand-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              Voltar para o Pix
            </Link>
          }
        >
          <span className="inline-flex items-center gap-2">
            <Construction aria-hidden className="size-4" />
            Esta parte do Pix está sendo construída.
          </span>
        </EmptyState>
      </div>
    </div>
  )
}
