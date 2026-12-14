import { Check, X } from 'lucide-react'
import { AlertDialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { Button } from '@/components/actions/Button'
import { cn } from '@/lib/cn'
import { backdropClass, panelClass } from './overlayStyles'
import { useReturnFocus } from './useReturnFocus'

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** A pergunta, como no Figma: "Tem certeza que deseja excluir…?" */
  title: string
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  /** Mostra "carregando" no botão de confirmar enquanto a ação acontece. */
  loading?: boolean
}

/**
 * Confirmação antes de uma ação que não se desfaz (Figma "Confirmação"). Não fecha
 * clicando fora, e o foco começa em "voltar", a escolha segura.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel = 'Sim, confirmar',
  cancelLabel = 'Não, voltar',
  onConfirm,
  loading,
}: ConfirmDialogProps) {
  const returnFocus = useReturnFocus(open)
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={backdropClass} />
        <AlertDialog.Content
          onCloseAutoFocus={returnFocus}
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col gap-6 rounded-lg p-8 outline-none sm:p-10',
            panelClass,
          )}
        >
          <AlertDialog.Title className="text-modal-title text-content">{title}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="flex flex-col gap-4 text-body text-content">{children}</div>
          </AlertDialog.Description>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary" icon={X}>
                {cancelLabel}
              </Button>
            </AlertDialog.Cancel>
            <Button variant="secondary" icon={Check} loading={loading} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
