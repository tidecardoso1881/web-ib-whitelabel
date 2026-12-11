import { useLayoutEffect, useRef } from 'react'

/**
 * Guarda quem tinha o foco quando a janela abriu e devolve o foco a ele ao fechar.
 * O Radix só faz isso sozinho quando a janela é aberta pelo próprio Trigger; aqui as
 * janelas são controladas por estado, então o foco iria para o fim da página.
 */
export function useReturnFocus(open: boolean) {
  const opener = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    // Roda antes do Radix mover o foco para dentro da janela.
    if (open && document.activeElement instanceof HTMLElement) {
      opener.current = document.activeElement
    }
  }, [open])
  return (event: Event) => {
    event.preventDefault()
    opener.current?.focus()
    opener.current = null
  }
}
