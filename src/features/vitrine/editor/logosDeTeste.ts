import type userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'

/** PNG de 1x1 pixel, só para os testes importarem logos pelo painel. */
const PNG_MINUSCULO =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

export const logoDeTeste = (nome: string) =>
  new File([Uint8Array.from(atob(PNG_MINUSCULO), (c) => c.charCodeAt(0))], nome, {
    type: 'image/png',
  })

/** Importa os logos pedidos pelo painel "Importar logo" (por padrão, os três obrigatórios). */
export async function importarLogos(
  user: ReturnType<typeof userEvent.setup>,
  quais: readonly ('normal' | 'negativo' | 'símbolo')[] = ['normal', 'negativo', 'símbolo'],
) {
  for (const qual of quais) {
    await user.upload(screen.getByLabelText(`Enviar logo ${qual}`), logoDeTeste(`${qual}.png`))
  }
}
