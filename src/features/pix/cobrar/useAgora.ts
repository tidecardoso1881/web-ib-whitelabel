import { useEffect, useState } from 'react'

/**
 * Hora atual que se atualiza a cada minuto, para a situação de um QR Code dinâmico
 * passar a "Expirada" sozinha quando a validade acaba, com a tela aberta.
 */
export function useAgora(intervaloMs = 60_000) {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), intervaloMs)
    return () => clearInterval(t)
  }, [intervaloMs])
  return agora
}
