// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Toaster } from '@/components/feedback/Toaster'
import { chooseAccount, demoUser, startSession } from '@/servicos'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { contaRoutes } from '../ContaRoutes'

function App() {
  const router = createMemoryRouter(
    [
      {
        path: '/banco',
        element: (
          <Toaster position="top">
            <Outlet />
          </Toaster>
        ),
        children: [contaRoutes],
      },
    ],
    { initialEntries: ['/banco/conta/dados'] },
  )
  return (
    <BrandProvider>
      <RouterProvider router={router} />
    </BrandProvider>
  )
}

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount('atlas')
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

describe('H12.4 Dados cadastrais', () => {
  it('H12.4-a mostra empresa, endereço, contato, representantes e conta', async () => {
    const { container } = render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Dados cadastrais' })).toBeVisible()
    for (const nome of ['Empresa', 'Endereço', 'Contato', 'Representantes', 'Conta']) {
      expect(await screen.findByRole('heading', { level: 2, name: nome })).toBeVisible()
    }
    const empresa = screen.getByRole('heading', { name: 'Empresa' }).closest('section')
    expect(empresa).not.toBeNull()
    expect(within(empresa as HTMLElement).getByText('Razão social')).toBeVisible()
    expect(within(empresa as HTMLElement).getByText('Nome fantasia')).toBeVisible()
    expect(within(empresa as HTMLElement).getByText('CNPJ')).toBeVisible()
    expect(within(empresa as HTMLElement).getByText('21/05/2018')).toBeVisible()
    expect(within(empresa as HTMLElement).getByText('Natureza')).toBeVisible()
    const conta = screen.getByRole('heading', { name: 'Conta' }).closest('section')
    expect(within(conta as HTMLElement).getByText('Agência')).toBeVisible()
    expect(within(conta as HTMLElement).getByText('12345-6')).toBeVisible()
    const tabela = screen.getByRole('table', { name: 'Representantes da empresa' })
    expect(within(tabela).getByText('Marina Duarte')).toBeVisible()
    expect(within(tabela).getByText('***.456.789-**')).toBeVisible()
    expect(within(tabela).getByText('Administrar a conta')).toBeVisible()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H12.4-b motivo curto mostra erro; motivo válido mostra o protocolo e a solicitação em análise', async () => {
    const user = userEvent.setup()
    const { baseElement } = render(<App />)
    expect(await screen.findByText('Nenhuma solicitação')).toBeVisible()
    await user.click(await screen.findByRole('button', { name: 'Solicitar alteração' }))
    const janela = await screen.findByRole('dialog', { name: 'Solicitar alteração' })
    const motivo = within(janela).getByRole('textbox', { name: 'Motivo da alteração' })
    await user.type(motivo, 'curto')
    await user.click(within(janela).getByRole('button', { name: 'Enviar solicitação' }))
    expect(within(janela).getByText(/Conte o motivo em 10 a 500/)).toBeVisible()
    expect(motivo).toHaveAttribute('aria-invalid', 'true')
    expect(motivo).toHaveFocus()
    expect(await axeViolations(baseElement)).toEqual([])

    await user.clear(motivo)
    await user.type(motivo, 'Mudamos o endereço da sede.')
    await user.click(within(janela).getByRole('button', { name: 'Enviar solicitação' }))
    const ok = await screen.findByRole('dialog', { name: 'Solicitação enviada' })
    expect(within(ok).getByText(/ALT-\d{8}-\d{3}/)).toBeVisible()
    await user.click(within(ok).getByRole('button', { name: 'Concluir' }))
    const lista = await screen.findByRole('table', { name: /Solicitações de alteração/ })
    expect(within(lista).getByText(/ALT-\d{8}-\d{3}/)).toBeVisible()
    expect(within(lista).getByText('Em análise')).toBeVisible()
    expect(within(lista).getByText('Mudamos o endereço da sede.')).toBeVisible()
  })
})
