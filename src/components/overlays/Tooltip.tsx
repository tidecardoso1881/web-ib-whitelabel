import { Tooltip as R } from 'radix-ui'
import type { ReactElement, ReactNode } from 'react'

/**
 * Dica que aparece ao passar o mouse ou focar pelo teclado (Figma "Tooltip escuro").
 * Só complementa: o que é essencial não pode ficar escondido numa dica.
 */
export function Tooltip({
  content,
  children,
  side = 'top',
}: {
  content: ReactNode
  /** Um único elemento focável (botão, link). */
  children: ReactElement
  side?: 'top' | 'right' | 'bottom' | 'left'
}) {
  return (
    <R.Provider delayDuration={300}>
      <R.Root>
        <R.Trigger asChild>{children}</R.Trigger>
        <R.Portal>
          <R.Content
            side={side}
            sideOffset={6}
            collisionPadding={8}
            className="z-50 max-w-xs rounded-md border border-line-subtle bg-app px-3 py-2 text-detail text-content shadow-md"
          >
            {content}
            <R.Arrow className="fill-app" />
          </R.Content>
        </R.Portal>
      </R.Root>
    </R.Provider>
  )
}
