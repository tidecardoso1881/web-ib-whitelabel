// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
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
          <Toaster>
            <Outlet />
          </Toaster>
        ),
        children: [contaRoutes, { path: '*', element: <p>Outra área</p> }],
      },
    ],
    { initialEntries: ['/banco/conta/seguranca'] },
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

const senhaDigitada = async (user: ReturnType<typeof userEvent.setup>) => {
  const dialogo = await screen.findByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = within(dialogo).getAllByRole('button', { name: /^\d ou \d$/ })[0]
  for (let i = 0; i < 6; i++) await user.click(tecla)
  await user.click(within(dialogo).getByRole('button', { name: 'Confirmar' }))
}

const tokenDigitado = async (user: ReturnType<typeof userEvent.setup>, codigo: string) => {
  const dialogo = await screen.findByRole('dialog', { name: 'Autenticação' })
  await user.click(within(dialogo).getByRole('textbox', { name: 'Número 1 de 6' }))
  await user.keyboard(codigo)
  await user.click(within(dialogo).getByRole('button', { name: 'Autenticar' }))
}

describe('H12.5 Segurança', () => {
  it('H12.5-a marca as regras da nova senha em tempo real e recusa confirmação diferente', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Trocar senha eletrônica' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/8 dígitos/)).toHaveTextContent('pendente')

    await user.type(screen.getByLabelText('Senha atual'), '123456')
    await user.type(screen.getByLabelText('Nova senha'), '12345678')
    expect(screen.getByText(/Sem sequência/)).toHaveTextContent('pendente')
    expect(screen.getByText(/8 dígitos/)).toHaveTextContent('atendida')

    await user.clear(screen.getByLabelText('Nova senha'))
    await user.type(screen.getByLabelText('Nova senha'), '48271950')
    for (const regra of [
      /8 dígitos/,
      /Só números/,
      /Sem sequência/,
      /todos os dígitos iguais/,
      /Diferente da atual/,
    ])
      expect(screen.getByText(regra)).toHaveTextContent('atendida')

    await user.type(screen.getByLabelText('Confirmar nova senha'), '48271951')
    await user.click(screen.getByRole('button', { name: 'Trocar senha' }))
    const confirmacao = screen.getByLabelText('Confirmar nova senha')
    expect(confirmacao).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('A confirmação é diferente da nova senha.')).toBeInTheDocument()
    expect(confirmacao).toHaveFocus()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H12.5-b troca a senha com senha eletrônica e token e mostra o sucesso', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText('Senha atual'), '123456')
    await user.type(screen.getByLabelText('Nova senha'), '48271950')
    await user.type(screen.getByLabelText('Confirmar nova senha'), '48271950')
    await user.click(screen.getByRole('button', { name: 'Trocar senha' }))
    await senhaDigitada(user)
    await tokenDigitado(user, '123456')
    expect((await screen.findAllByText('Senha eletrônica alterada')).length).toBeGreaterThan(0)
    expect(screen.getByLabelText('Senha atual')).toHaveValue('')
  })

  it('H12.5-c lista os dispositivos e remove outro depois da confirmação', async () => {
    const user = userEvent.setup()
    render(<App />)
    const tabela = await screen.findByRole('table', { name: 'Dispositivos com acesso à conta' })
    const atual = within(tabela).getByRole('row', { name: /Computador do escritório/ })
    expect(within(atual).getByText('Este computador')).toBeInTheDocument()
    expect(within(atual).queryByRole('button', { name: /Remover/ })).not.toBeInTheDocument()

    await user.click(within(tabela).getByRole('button', { name: 'Remover Tablet do escritório' }))
    const dialogo = await screen.findByRole('alertdialog', { name: 'Remover este dispositivo?' })
    await user.click(within(dialogo).getByRole('button', { name: 'Sim, remover' }))
    await waitFor(() =>
      expect(within(tabela).queryByText('Tablet do escritório')).not.toBeInTheDocument(),
    )
  })

  it('H12.5-d mostra o token, bloqueia com confirmação e ativa um novo com código de exemplo', async () => {
    const user = userEvent.setup()
    render(<App />)
    const secao = await screen.findByRole('region', { name: 'Token' })
    expect(await within(secao).findByText('Ativo')).toBeInTheDocument()
    expect(within(secao).getByText('•••• 2612')).toBeInTheDocument()

    await user.click(within(secao).getByRole('button', { name: 'Bloquear token' }))
    const confirmacao = await screen.findByRole('alertdialog', { name: 'Bloquear o token?' })
    await user.click(within(confirmacao).getByRole('button', { name: 'Sim, bloquear' }))
    expect(await within(secao).findByText('Bloqueado')).toBeInTheDocument()

    await user.click(within(secao).getByRole('button', { name: 'Ativar novo token' }))
    const passos = await screen.findByRole('dialog', { name: 'Ativar novo token' })
    await user.click(within(passos).getByRole('button', { name: 'Continuar' }))
    const campo = within(passos).getByLabelText('Código do novo token')
    await user.type(campo, '000000')
    await user.click(within(passos).getByRole('button', { name: 'Ativar token' }))
    expect(await within(passos).findByText('Código inválido ou expirado.')).toBeInTheDocument()

    await user.clear(campo)
    await user.type(campo, '482916')
    await user.click(within(passos).getByRole('button', { name: 'Ativar token' }))
    expect(await within(secao).findByText('Ativo')).toBeInTheDocument()
    expect(within(secao).getByText('•••• 2916')).toBeInTheDocument()
  })

  it('H12.5-e mostra os últimos 10 acessos com data, hora, dispositivo e resultado', async () => {
    render(<App />)
    const tabela = await screen.findByRole('table', { name: 'Últimos acessos à conta' })
    for (const nome of ['Data', 'Hora', 'Dispositivo', 'Resultado'])
      expect(
        within(tabela).getByRole('columnheader', { name: new RegExp(nome) }),
      ).toBeInTheDocument()
    expect(within(tabela).getAllByRole('row')).toHaveLength(11)
    expect(within(tabela).getByText('Negado')).toBeInTheDocument()
  })
})
