import type userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'

/**
 * Apoio dos testes do "Monte seu banco": importa imagens pelo painel. Fica em src/test (como render.tsx)
 * porque usa o @testing-library e não pode ser importado pelo app.
 */

/** PNG de 1x1 pixel, só para os testes importarem imagens pelo painel. */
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

/** Importa a imagem do login pelo painel "Importar imagem". */
export async function importarImagemDoLogin(user: ReturnType<typeof userEvent.setup>) {
  await user.upload(screen.getByLabelText('Enviar imagem do login'), logoDeTeste('login.png'))
}

/** Importa as quatro imagens obrigatórias (os três logos e a imagem do login). */
export async function importarTodasAsImagens(user: ReturnType<typeof userEvent.setup>) {
  await importarLogos(user)
  await importarImagemDoLogin(user)
}
