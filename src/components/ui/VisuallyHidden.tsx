import type { ReactNode } from 'react'

/** Conteúdo só para leitor de tela (fica fora da tela, mas é lido). */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>
}
