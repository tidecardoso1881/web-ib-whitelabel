import { Info } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Tooltip } from '@/components/overlays/Tooltip'
import { cn } from '@/lib/cn'

/** Bloco das telas do Pix: título, texto de apoio opcional e conteúdo, no cartão do portal. */
export function PixCard({
  title,
  description,
  info,
  actions,
  children,
  className,
}: {
  title: string
  description?: ReactNode
  /** Explicação curta no ícone (i) ao lado do título. */
  info?: string
  /** Botão ou link no canto do título, ex.: "Gerir chaves Pix". */
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className={cn('flex flex-col gap-4 rounded-lg bg-surface p-6 shadow-card', className)}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h2 id={id} className="text-subtitle text-content">
              {title}
            </h2>
            {info && (
              <Tooltip content={info}>
                <button
                  type="button"
                  aria-label={`Sobre ${title}`}
                  className="flex size-6 items-center justify-center rounded-full text-content-secondary hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
                >
                  <Info aria-hidden className="size-4" />
                </button>
              </Tooltip>
            )}
          </div>
          {description && <p className="text-detail text-content-secondary">{description}</p>}
        </div>
        {actions}
      </header>
      {children}
    </section>
  )
}

/** Link com cara de botão secundário, para levar a outra tela (ex.: "Ver extrato Pix"). */
export const pixLinkButton =
  'inline-flex h-control-sm items-center gap-2 rounded-md border border-brand-primary px-4 text-detail text-content hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-line-focus'
