import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@ib/ui/lib/cn'
import { backdropClass, panelClass } from './overlayStyles'
import { useReturnFocus } from './useReturnFocus'

export interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** Frase de apoio logo abaixo do título (lida junto com ele). */
  description?: ReactNode
  children?: ReactNode
  /** Botões no pé da janela. */
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  /** Mostra o X no canto (padrão: sim). */
  closable?: boolean
}

const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }

/**
 * Janela sobre a tela (Figma: confirmação, exportar, token). Prende o foco dentro,
 * fecha com Esc ou clicando fora, e devolve o foco para quem abriu.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'sm',
  closable = true,
}: ModalProps) {
  const returnFocus = useReturnFocus(open)
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={backdropClass} />
        <Dialog.Content
          onCloseAutoFocus={returnFocus}
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-6 overflow-y-auto rounded-lg p-8 outline-none sm:p-10',
            panelClass,
            widths[size],
          )}
        >
          <div className="flex items-start gap-4">
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <Dialog.Title className="text-modal-title text-content">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="text-body text-content-secondary">
                  {description}
                </Dialog.Description>
              ) : (
                <Dialog.Description className="sr-only">{title}</Dialog.Description>
              )}
            </div>
            {closable && (
              <Dialog.Close
                aria-label="Fechar"
                className="-mt-1 -mr-2 flex size-8 shrink-0 items-center justify-center rounded-md text-content-secondary hover:text-content focus-visible:outline-2 focus-visible:outline-line-focus"
              >
                <X aria-hidden className="size-5" />
              </Dialog.Close>
            )}
          </div>
          {children && <div className="text-body text-content">{children}</div>}
          {footer && (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
