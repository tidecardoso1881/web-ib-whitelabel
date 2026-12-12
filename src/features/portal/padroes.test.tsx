// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setHideValues } from '@/components/data/hideValues'
import { demoDelay } from '@/demo/conta'
import { chooseAccount, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { TransactionDetail } from '@/features/comprovante/TransactionDetail'
import { HomePage } from '@/features/home/HomePage'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { ComingSoonArea } from './ComingSoonArea'
import { PortalLayout } from './PortalLayout'

function App({ start }: { start: string }) {
  const router = createMemoryRouter(
    [
      {
        path: '/banco',
        element: (
          <BrandProvider>
            <PortalLayout />
          </BrandProvider>
        ),
        children: [
          { index: true, element: <HomePage /> },
          { path: 'em-breve/:area', element: <ComingSoonArea /> },
          { path: 'comprovante/:id', element: <TransactionDetail /> },
        ],
      },
    ],
    { initialEntries: [start] },
  )
  return <RouterProvider router={router} />
}

const trail = () => screen.getByRole('navigation', { name: 'Você está em' })

beforeEach(() => {
  demoDelay.min = demoDelay.max = 0
  startSession(demoUser.id)
  chooseAccount('atlas')
})
afterEach(() => {
  setHideValues(false)
  sessionStorage.clear()
  localStorage.clear()
})

describe('Padrões do benchmark', () => {
  it('B2 trilha e cabeçalho na Início e numa área', async () => {
    const { unmount } = render(<App start="/banco" />)
    await screen.findByText('Pagos')
    expect(within(trail()).getByText('Início')).toHaveAttribute('aria-current', 'page')
    expect(
      screen.getByText('O resumo da sua empresa. Organize os cards do seu jeito.'),
    ).toBeInTheDocument()
    unmount()

    render(<App start="/banco/em-breve/pix" />)
    expect(within(trail()).getByRole('link', { name: 'Início' })).toHaveAttribute('href', '/banco')
    expect(within(trail()).getByText('Pix')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('heading', { level: 1, name: 'Pix' })).toBeInTheDocument()
  })

  it('B3 ocultar valores esconde todo valor da Home, do topo e das notificações', async () => {
    const user = userEvent.setup()
    setHideValues(true)
    render(<App start="/banco" />)
    await screen.findByText('Pagos')
    await user.click(screen.getByRole('button', { name: /Notificações/ }))
    await screen.findByText('Pix recebido')
    expect(document.body.textContent).not.toMatch(/\d{1,3}(\.\d{3})*,\d{2}/)
  })

  it('B4 faixa de atalhos com Novidade e Organizar atalhos guardado', async () => {
    const user = userEvent.setup()
    render(<App start="/banco/em-breve/pix" />)
    const faixa = screen.getByRole('list', { name: 'Atalhos de Pix' })
    expect(
      within(faixa).getByRole('button', { name: /Pix agendado.*novidade/ }),
    ).toBeInTheDocument()
    await user.click(within(faixa).getByRole('button', { name: 'Organizar atalhos' }))
    await user.click(await screen.findByRole('checkbox', { name: 'Ler QR code' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(within(faixa).queryByRole('button', { name: 'Ler QR code' })).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('ib:atalhos:pix')!)).not.toContain('qr')
  })

  it('B6 comprovante em página: trilha, status, código, total, sem violações', async () => {
    const { container } = render(<App start="/banco/comprovante/m1" />)
    expect(within(trail()).getByRole('link', { name: 'Extrato' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Comprovante' })).toBeInTheDocument()
    expect(screen.getAllByText('Concluída').length).toBeGreaterThan(0)
    expect(screen.getByText('Valor enviado')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Copiar código de autenticação' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Baixar comprovante' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('B6 comprovante inexistente avisa sem erro', () => {
    render(<App start="/banco/comprovante/nada" />)
    expect(screen.getByText('Comprovante não encontrado')).toBeInTheDocument()
  })
})
