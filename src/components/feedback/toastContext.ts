import { createContext, useContext } from 'react'

export interface ToastInput {
  title: string
  description?: string
  /** "erro" é anunciado na hora pelo leitor de tela; os outros, quando a pessoa para. */
  tone?: 'info' | 'erro'
  /** Tempo na tela em milissegundos (padrão 5 s). */
  duration?: number
}

export const ToastContext = createContext<((t: ToastInput) => void) | null>(null)

/** Mostra um aviso rápido (toast). Precisa estar dentro do `Toaster`. */
export function useToast() {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast precisa estar dentro do <Toaster>')
  return show
}
