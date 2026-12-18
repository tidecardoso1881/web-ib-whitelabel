// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'
import { chooseAccount, demoUser, startSession } from '@/servicos'
import { renderWithBrand } from '@/test/render'
import { Topbar } from './Topbar'

afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

it('o avatar inclui as iniciais visíveis no nome acessível e abre o menu do usuário', async () => {
  const user = userEvent.setup()
  startSession(demoUser.id)
  chooseAccount(demoUser.contas[0].id)
  renderWithBrand(<Topbar />)

  const avatar = screen.getByRole('button', { name: 'Menu de Marina Duarte, MD' })
  expect(avatar).toHaveTextContent('MD')
  await user.click(avatar)
  expect(await screen.findByRole('menuitem', { name: 'Meu perfil' })).toBeVisible()
})
