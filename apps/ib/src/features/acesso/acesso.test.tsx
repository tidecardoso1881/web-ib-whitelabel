// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { chooseAccount, startSession } from '@/servicos'
import { demoUser } from '@/servicos'
import { AccountPicker } from './AccountPicker'
import { ForgotPassword } from './ForgotPassword'
import { LoginScreen } from './LoginScreen'
import { PortalProvisorio } from './PortalProvisorio'
import { RequireSession } from './RequireSession'

function App({ start = '/entrar' }: { start?: string }) {
  return (
    <MemoryRouter initialEntries={[start]}>
      <BrandProvider>
        <Routes>
          <Route path="/entrar" element={<LoginScreen />} />
          <Route
            path="/entrar/conta"
            element={
              <RequireSession needAccount={false}>
                <AccountPicker />
              </RequireSession>
            }
          />
          <Route path="/esqueci-a-senha" element={<ForgotPassword />} />
          <Route
            path="/banco"
            element={
              <RequireSession>
                <PortalProvisorio />
              </RequireSession>
            }
          />
        </Routes>
      </BrandProvider>
    </MemoryRouter>
  )
}

afterEach(() => sessionStorage.clear())

async function typePassword(user: ReturnType<typeof userEvent.setup>) {
  const dialog = await screen.findByRole('dialog', { name: 'Senha eletrônica' })
  const keys = within(dialog).getAllByRole('button', { name: /^\d ou \d$/ })
  for (let i = 0; i < 6; i++) await user.click(keys[0])
  await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }))
}

async function typeToken(user: ReturnType<typeof userEvent.setup>, code: string) {
  const dialog = await screen.findByRole('dialog', { name: 'Autenticação' })
  await user.click(within(dialog).getByRole('textbox', { name: 'Número 1 de 6' }))
  await user.keyboard(code)
  await user.click(within(dialog).getByRole('button', { name: 'Autenticar' }))
  return dialog
}

describe('E2 Acesso', () => {
  it('H2.1-a/d login com a marca, dica de CPF e sem violações de acessibilidade', async () => {
    const { container } = render(<App />)
    expect(screen.getByRole('heading', { name: 'Acesse sua conta' })).toBeInTheDocument()
    expect(screen.getByText(demoUser.cpf)).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H2.1-c CPF inválido mostra erro e não avança', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('CPF'), '12345678900')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByText('CPF inválido')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('H2.1-b, H2.2-c e H2.2-b CPF, senha, token errado e token certo levam à escolha da conta', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('CPF'), '12345678909')
    expect(screen.getByLabelText('CPF')).toHaveValue('123.456.789-09')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    await typePassword(user)
    const dialog = await typeToken(user, '000000')
    expect(within(dialog).getByText(/token inválido/i)).toBeInTheDocument()
    expect(within(dialog).getByText(/aplicativo do banco/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('textbox', { name: 'Número 1 de 6' }))
    await user.keyboard('{Control>}a{/Control}')
    await typeToken(user, '123456')
    expect(await screen.findByRole('heading', { name: 'Escolha a conta' })).toBeInTheDocument()
  })

  it('H2.3-a/b/c lista as 3 contas, entra na escolhida e troca sem sair', async () => {
    const user = userEvent.setup()
    startSession(demoUser.id)
    render(<App start="/entrar/conta" />)
    const buttons = screen.getAllByRole('button', { name: /Conta \d/ })
    expect(buttons).toHaveLength(3)
    await user.click(screen.getByRole('button', { name: /Nova Rota/ }))
    expect(screen.getByRole('heading', { name: 'Nova Rota Logística S.A.' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Trocar de conta' }))
    expect(screen.getByRole('button', { name: /Nova Rota/ })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  it('H2.4-a/b esqueci a senha em 3 passos termina em "Senha alterada"', async () => {
    const user = userEvent.setup()
    render(<App start="/esqueci-a-senha" />)
    await user.type(screen.getByLabelText('CPF'), '12345678909')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.type(screen.getByLabelText(/Código/), '123456')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.type(screen.getByLabelText('Nova senha'), '246810')
    await user.type(screen.getByLabelText('Repita a nova senha'), '246811')
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }))
    expect(screen.getByText('As senhas não são iguais')).toBeInTheDocument()
    await user.clear(screen.getByLabelText('Repita a nova senha'))
    await user.type(screen.getByLabelText('Repita a nova senha'), '246810')
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }))
    expect(screen.getByRole('heading', { name: 'Senha alterada' })).toBeInTheDocument()
  })

  it('H2.4-a aplica a máscara ao CPF colado de uma vez e avança ao enviar', async () => {
    const user = userEvent.setup()
    render(<App start="/esqueci-a-senha" />)
    const recuperacao = screen.getByRole('form', { name: 'Esqueci a senha' })
    const cpf = within(recuperacao).getByLabelText('CPF')

    await user.click(cpf)
    await user.paste('12345678909')
    expect(cpf).toHaveValue('123.456.789-09')

    await user.keyboard('{Enter}')
    expect(screen.getByLabelText(/Código/)).toBeInTheDocument()
  })

  it('H2.5-a/b sair volta ao login, e sem sessão o banco não abre', async () => {
    const user = userEvent.setup()
    startSession(demoUser.id)
    chooseAccount('atlas')
    render(<App start="/banco" />)
    await user.click(screen.getByRole('button', { name: 'Sair' }))
    expect(screen.getByRole('heading', { name: 'Acesse sua conta' })).toBeInTheDocument()
    expect(sessionStorage.getItem('ib:session')).toBeNull()
  })

  it('H2.5-b sem sessão, o endereço do banco cai no login', () => {
    render(<App start="/banco" />)
    expect(screen.getByRole('heading', { name: 'Acesse sua conta' })).toBeInTheDocument()
  })

  it('H2.5-c a sessão guarda só quem entrou e a conta, nunca senha ou token', async () => {
    startSession(demoUser.id)
    chooseAccount('atlas')
    await waitFor(() => expect(sessionStorage.getItem('ib:session')).toBeTruthy())
    expect(Object.keys(JSON.parse(sessionStorage.getItem('ib:session')!)).sort()).toEqual([
      'accountId',
      'startedAt',
      'userId',
    ])
  })
})
