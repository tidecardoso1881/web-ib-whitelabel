import { X } from 'lucide-react'
import { Toast as R } from 'radix-ui'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastInput } from './toastContext'

interface Item extends ToastInput {
  id: number
}

/**
 * Avisos rápidos (Figma "toast"): cartão branco com texto escuro e um X para fechar.
 * Somem sozinhos; o tempo para quando o mouse está em cima ou o foco está no aviso.
 */
export function Toaster({
  children,
  position = 'bottom',
  viewportLabel,
}: {
  children: ReactNode
  /** top: o aviso desce do alto da tela, no centro. */
  position?: 'top' | 'bottom'
  /** Distingue as regiões quando uma página contém mais de uma fila de avisos. */
  viewportLabel?: string
}) {
  const [items, setItems] = useState<Item[]>([])
  const next = useRef(0)
  const show = useCallback((t: ToastInput) => {
    next.current += 1
    const id = next.current
    // No máximo três avisos ao mesmo tempo: o mais antigo sai.
    setItems((list) => [...list, { ...t, id }].slice(-3))
  }, [])
  const remove = (id: number) => setItems((list) => list.filter((i) => i.id !== id))

  return (
    <ToastContext.Provider value={show}>
      <R.Provider label="Aviso" swipeDirection={position === 'top' ? 'up' : 'right'}>
        {children}
        {items.map((t) => (
          <R.Root
            key={t.id}
            type={t.tone === 'erro' ? 'foreground' : 'background'}
            duration={t.duration ?? 5000}
            onOpenChange={(open) => !open && remove(t.id)}
            className={`flex w-full items-start gap-4 rounded-lg bg-light px-5 py-4 text-content-on-light shadow-md ${position === 'top' ? 'motion-safe:data-[state=open]:animate-toast-down' : ''}`}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <R.Title className="text-body font-medium">{t.title}</R.Title>
              {t.description && (
                <R.Description className="text-detail">{t.description}</R.Description>
              )}
            </div>
            <R.Close
              aria-label="Fechar aviso"
              className="flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-light-subtle focus-visible:outline-2 focus-visible:outline-line-focus"
            >
              <X aria-hidden className="size-5" />
            </R.Close>
          </R.Root>
        ))}
        <R.Viewport
          label={viewportLabel}
          className={
            position === 'top'
              ? 'fixed top-6 left-1/2 z-50 flex w-96 max-w-[calc(100%-3rem)] -translate-x-1/2 flex-col gap-3 outline-none'
              : 'fixed right-6 bottom-6 left-6 z-50 flex flex-col gap-3 outline-none sm:left-auto sm:w-96'
          }
        />
      </R.Provider>
    </ToastContext.Provider>
  )
}
