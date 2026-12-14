import { CircleAlert, CircleCheck, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'

export type AlertTone = 'info' | 'sucesso' | 'atencao' | 'erro'

const tones: Record<AlertTone, { icon: LucideIcon; text: string; line: string; label: string }> = {
  info: { icon: Info, text: 'text-info', line: 'border-info', label: 'Informação' },
  sucesso: { icon: CircleCheck, text: 'text-success', line: 'border-success', label: 'Sucesso' },
  atencao: { icon: TriangleAlert, text: 'text-warning', line: 'border-warning', label: 'Atenção' },
  erro: { icon: CircleAlert, text: 'text-danger', line: 'border-danger', label: 'Erro' },
}

/**
 * Aviso dentro da tela, perto do que ele explica (ex.: "Limite diário atingido").
 * Fica até a pessoa resolver ou fechar; para avisos rápidos, use o toast.
 */
export function Alert({
  tone = 'info',
  title,
  children,
  action,
  onClose,
  className,
}: {
  tone?: AlertTone
  title: string
  children?: ReactNode
  /** Um link ou botão do que fazer a seguir. */
  action?: ReactNode
  onClose?: () => void
  className?: string
}) {
  const t = tones[tone]
  const Icon = t.icon
  return (
    <div
      role={tone === 'erro' || tone === 'atencao' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-md border-l-4 bg-surface px-4 py-3',
        t.line,
        className,
      )}
    >
      <Icon aria-hidden className={cn('mt-0.5 size-5 shrink-0', t.text)} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-body font-medium text-content">
          <span className="sr-only">{t.label}: </span>
          {title}
        </p>
        {children && <div className="text-detail text-content-secondary">{children}</div>}
        {action && <div className="mt-1">{action}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar aviso"
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-content-secondary hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  )
}
