import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'
import { backdropClass } from './overlayStyles'
import { useReturnFocus } from './useReturnFocus'

export interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
  /** Barra fixa de botões no pé (Figma: "Fechar" e "Editar pagador"). */
  footer?: ReactNode
  /** Largura: md para detalhes, sm para filtros (Figma 753 e 471). */
  size?: 'md' | 'sm'
  /** Frase para o leitor de tela; sem ela, "Detalhes de <título>". */
  description?: string
}

/**
 * Painel lateral de detalhes (Figma "Pagador"): entra pela direita, rola por dentro
 * e mantém os botões fixos embaixo. Fecha com Esc, pelo X ou clicando fora.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  footer,
  size = 'md',
  description,
}: SheetProps) {
  const returnFocus = useReturnFocus(open)
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={backdropClass} />
        <Dialog.Content
          onCloseAutoFocus={returnFocus}
          className={cn(
            'fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line-subtle bg-linear-to-b from-app-end to-app text-content shadow-md outline-none',
            size === 'md' ? 'max-w-2xl' : 'max-w-md',
          )}
        >
          <div className="flex items-start gap-4 px-8 pt-10 pb-4 sm:px-12">
            <Dialog.Title className="flex-1 text-page-title text-brand-primary">
              {title}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {description ?? `Detalhes de ${title}`}
            </Dialog.Description>
            <Dialog.Close
              aria-label="Fechar painel"
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-content-secondary hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-8 pb-8 sm:px-12">{children}</div>
          {footer && (
            <div className="flex justify-between gap-3 border-t border-line-subtle bg-app px-8 py-5 sm:px-12">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Bloco "nome em cima, valor embaixo" dos detalhes (Figma: "CPF / CNPJ", "319…"). */
export function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-detail text-brand-primary">{label}</dt>
      <dd className="text-body break-words text-content">{children}</dd>
    </div>
  )
}

/** Seção de detalhes com título (Figma: "Endereço", "Perfis"). */
export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 pt-6">
      <h3 className="text-modal-title font-normal text-brand-primary">{title}</h3>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">{children}</dl>
    </section>
  )
}
