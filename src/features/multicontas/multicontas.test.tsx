// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setHideValues } from '@/components/data/hideValues'
import { Toaster } from '@/components/feedback/Toaster'
import { chooseAccount, demoUser, startSession } from '@/servicos'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { multicontasRoutes } from './MulticontasRoutes'

function App() {
  const router = createMemoryRouter(
    [
      {
        path: '/banco',
        children: [{ index: true, element: <p>Home da conta</p> }, multicontasRoutes],
      },
    ],
    { initialEntries: ['/banco/multicontas'] },
  )
  return (
    <BrandProvider>
      <Toaster position="top">
        <RouterProvider router={router} />
      </Toaster>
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
  setHideValues(false)
})

const tabela = () => screen.findByRole('table', { name: 'Contas do usuário' })

describe('H12.10 Multicontas', () => {
  it('H12.10-a mostra o saldo total, a quantidade de contas, o agendado e uma linha por conta', async () => {
    const { container } = render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Multicontas' })).toBeVisible()
    const resumo = await screen.findByRole('region', { name: 'Resumo das contas' })
    for (const nome of ['Saldo total', 'Contas', 'Total agendado'])
      expect(within(resumo).getByText(nome)).toBeInTheDocument()
    expect(within(resumo).getByText(String(demoUser.contas.length))).toBeInTheDocument()
    const t = await tabela()
    expect(within(t).getAllByRole('row')).toHaveLength(demoUser.contas.length + 1)
    for (const conta of demoUser.contas) {
      expect(within(t).getByText(conta.razaoSocial)).toBeInTheDocument()
    }
    expect(within(t).getAllByText(/^CNPJ \d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$/)).toHaveLength(
      demoUser.contas.length,
    )
    for (const cabecalho of ['Saldo', 'Entradas do dia', 'Saídas do dia', 'Agendado'])
      expect(
        within(t).getByRole('columnheader', { name: new RegExp(cabecalho) }),
      ).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H12.10-b mostra os próximos 7 dias com entradas e saídas', async () => {
    render(<App />)
    const secao = await screen.findByRole('region', { name: 'Próximos 7 dias' })
    const dias = within(secao).getAllByRole('listitem')
    expect(dias).toHaveLength(7)
    for (const dia of dias) {
      expect(within(dia).getByText('Entradas')).toBeInTheDocument()
      expect(within(dia).getByText('Saídas')).toBeInTheDocument()
    }
  })

  it('H12.10-c "Acessar esta conta" troca a sessão e vai para a Home', async () => {
    const user = userEvent.setup()
    render(<App />)
    const t = await tabela()
    await user.click(within(t).getByRole('button', { name: /^Acessar esta conta: Nova Rota/ }))
    expect(await screen.findByText('Home da conta')).toBeInTheDocument()
    const sessao = JSON.parse(sessionStorage.getItem('ib:session') ?? '{}') as {
      accountId?: string
    }
    expect(sessao.accountId).toBe('nova-rota')
  })

  it('H12.10-d a conta atual vem marcada e sem o botão de acessar', async () => {
    render(<App />)
    const t = await tabela()
    const linha = within(t).getByRole('row', { name: /Atlas/ })
    expect(within(linha).getByText('Conta atual')).toBeInTheDocument()
    expect(
      within(linha).queryByRole('button', { name: /Acessar esta conta/ }),
    ).not.toBeInTheDocument()
    const outra = within(t).getByRole('row', { name: /Nova Rota/ })
    expect(within(outra).queryByText('Conta atual')).not.toBeInTheDocument()
  })

  it('H12.10-e com "Ocultar valores" nenhum valor aparece', async () => {
    setHideValues(true)
    render(<App />)
    await tabela()
    await waitFor(() => expect(screen.getAllByLabelText('Valor oculto').length).toBeGreaterThan(5))
    expect(screen.queryByText(/R\$\s*\d/)).not.toBeInTheDocument()
  })
})
