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
import { mascararCelular, validarPerfil } from './validarPerfil'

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
    { initialEntries: ['/banco/conta/perfil'] },
  )
  return (
    <BrandProvider>
      <RouterProvider router={router} />
    </BrandProvider>
  )
}

type Usuario = ReturnType<typeof userEvent.setup>

async function autorizar(user: Usuario, token = '123456') {
  const senha = await screen.findByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = within(senha).getAllByRole('button', { name: /^\d ou \d$/ })[0]
  for (let i = 0; i < 6; i++) await user.click(tecla)
  await user.click(within(senha).getByRole('button', { name: 'Confirmar' }))
  const dialog = await screen.findByRole('dialog', { name: 'Autenticação' })
  await user.click(within(dialog).getByRole('textbox', { name: 'Número 1 de 6' }))
  await user.keyboard(token)
  await user.click(within(dialog).getByRole('button', { name: 'Autenticar' }))
}

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount('atlas')
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

describe('H12.3 regras do formulário', () => {
  it('H12.3-b máscara do celular e erros por campo', () => {
    expect(mascararCelular('11912345678')).toBe('(11) 91234-5678')
    expect(mascararCelular('1112345678')).toBe('(11) 1234-5678')
    const r = validarPerfil({ nome: 'Ab', email: 'x', celular: '123' })
    expect(Object.keys(r.erros)).toEqual(['nome', 'email', 'celular'])
    expect(
      validarPerfil({ nome: 'Ana Souza', email: 'ana@exemplo.com.br', celular: '(11) 91234-5678' })
        .dados,
    ).not.toBeNull()
  })
})

describe('H12.3 Meu perfil', () => {
  it('H12.3-a mostra avatar, nome, cargo, e-mail, celular, CPF, perfil e último acesso', async () => {
    const { container } = render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Meu perfil' })).toBeVisible()
    expect(await screen.findByRole('heading', { level: 2, name: 'Marina Duarte' })).toBeVisible()
    expect(screen.getByTestId('perfil-avatar')).toHaveTextContent('MD')
    expect(screen.getByText('Gerente administrativa')).toBeVisible()
    expect(screen.getByText('marina.duarte@exemplo.com.br')).toBeVisible()
    expect(screen.getByText('(11) 90000-2612')).toBeVisible()
    expect(screen.getByText('***.456.789-**')).toBeVisible()
    expect(screen.getByText('Administradora')).toBeVisible()
    expect(screen.getByText(/11\/12\/2026 às 09:40/)).toBeVisible()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H12.3-b dado inválido mostra erro no campo e leva o foco ao primeiro inválido', async () => {
    const user = userEvent.setup()
    const { baseElement } = render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Editar' }))
    const painel = await screen.findByRole('dialog', { name: 'Editar perfil' })
    const nome = within(painel).getByRole('textbox', { name: 'Nome' })
    await user.clear(nome)
    await user.type(nome, 'Ab')
    const email = within(painel).getByRole('textbox', { name: 'E-mail' })
    await user.clear(email)
    await user.type(email, 'sem-arroba')
    await user.click(within(painel).getByRole('button', { name: 'Salvar' }))
    expect(within(painel).getByText(/Informe o nome com 3 a 80/)).toBeVisible()
    expect(within(painel).getByText(/Informe um e-mail válido/)).toBeVisible()
    expect(nome).toHaveAttribute('aria-invalid', 'true')
    expect(nome).toHaveFocus()
    expect(screen.queryByRole('dialog', { name: 'Senha eletrônica' })).not.toBeInTheDocument()
    expect(await axeViolations(baseElement)).toEqual([])
  })

  it('H12.3-b dado válido, com senha e token, salva e mostra aviso de sucesso', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Editar' }))
    const painel = await screen.findByRole('dialog', { name: 'Editar perfil' })
    const celular = within(painel).getByRole('textbox', { name: 'Celular' })
    await user.clear(celular)
    await user.type(celular, '11955554444')
    expect(celular).toHaveValue('(11) 95555-4444')
    await user.click(within(painel).getByRole('button', { name: 'Salvar' }))
    await autorizar(user)
    expect(await screen.findByText('Perfil atualizado')).toBeVisible()
    expect(await screen.findByText('(11) 95555-4444')).toBeVisible()
    expect(screen.queryByRole('dialog', { name: 'Editar perfil' })).not.toBeInTheDocument()
  })

  it('H12.3-b token recusado não salva', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Editar' }))
    const painel = await screen.findByRole('dialog', { name: 'Editar perfil' })
    const email = within(painel).getByRole('textbox', { name: 'E-mail' })
    await user.clear(email)
    await user.type(email, 'nova@exemplo.com.br')
    await user.click(within(painel).getByRole('button', { name: 'Salvar' }))
    await autorizar(user, '000000')
    expect(await screen.findByText(/Token inválido/)).toBeVisible()
    expect(screen.queryByText('Perfil atualizado')).not.toBeInTheDocument()
  })

  it('H12.3-c mudar o nome muda as iniciais na hora', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Editar' }))
    const painel = await screen.findByRole('dialog', { name: 'Editar perfil' })
    const nome = within(painel).getByRole('textbox', { name: 'Nome' })
    await user.clear(nome)
    await user.type(nome, 'Paula Reis')
    await user.click(within(painel).getByRole('button', { name: 'Salvar' }))
    await autorizar(user)
    expect(await screen.findByRole('heading', { level: 2, name: 'Paula Reis' })).toBeVisible()
    expect(screen.getByTestId('perfil-avatar')).toHaveTextContent('PR')
  })
})
