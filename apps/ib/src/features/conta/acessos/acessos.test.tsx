// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { chooseAccount, demoUser, startSession } from '@/servicos'
import { setHideValues } from '@/components/data/hideValues'
import { Toaster } from '@/components/feedback/Toaster'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { contaRoutes } from '../ContaRoutes'

const atlas = demoUser.contas[0]

function App() {
  const router = createMemoryRouter([{ path: '/banco', children: [contaRoutes] }], {
    initialEntries: ['/banco/conta/acessos'],
  })
  return (
    <BrandProvider>
      <Toaster position="top">
        <RouterProvider router={router} />
      </Toaster>
    </BrandProvider>
  )
}

beforeAll(() => {
  Element.prototype.scrollIntoView = () => {}
})
beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount(atlas.id)
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

const tabela = () => screen.findByRole('table', { name: 'Usuários da conta' })

async function autorizar(user: ReturnType<typeof userEvent.setup>) {
  const senha = await screen.findByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = within(senha).getAllByRole('button', { name: /^\d ou \d$/ })[0]
  for (let i = 0; i < 6; i++) await user.click(tecla)
  await user.click(within(senha).getByRole('button', { name: 'Confirmar' }))
  const token = await screen.findByRole('dialog', { name: 'Autenticação' })
  await user.click(within(token).getByRole('textbox', { name: 'Número 1 de 6' }))
  await user.keyboard('123456')
  await user.click(within(token).getByRole('button', { name: 'Autenticar' }))
}

describe('H12.2 Gestão de acessos', () => {
  it('H12.2-a lista os usuários com busca e filtro por status, sem violações de acessibilidade', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Gestão de acessos' }),
    ).toBeVisible()
    const t = await tabela()
    for (const nome of ['Nome', 'E-mail', 'Perfil', 'Alçada', 'Status', 'Ações'])
      expect(within(t).getByRole('columnheader', { name: new RegExp(nome) })).toBeInTheDocument()
    expect(within(t).getByText('Rafael Mendes')).toBeInTheDocument()
    expect(within(t).getByText('Convite enviado')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])

    await user.type(screen.getByRole('searchbox', { name: /Buscar usuário/ }), 'rafael')
    await waitFor(() => expect(screen.queryByText('Luciana Prado')).not.toBeInTheDocument())
    expect(screen.getByText('Rafael Mendes')).toBeInTheDocument()
    await user.clear(screen.getByRole('searchbox', { name: /Buscar usuário/ }))

    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(await screen.findByRole('option', { name: 'Bloqueado' }))
    await waitFor(() => expect(screen.queryByText('Rafael Mendes')).not.toBeInTheDocument())
    expect(screen.getByText('Paulo Teixeira')).toBeInTheDocument()
  })

  it('H12.2-b cadastra um usuário com CPF válido e token, e ele entra como Convite enviado', async () => {
    const user = userEvent.setup()
    render(<App />)
    await tabela()
    await user.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const painel = await screen.findByRole('dialog', { name: 'Novo usuário' })

    await user.click(within(painel).getByRole('button', { name: 'Enviar convite' }))
    expect(within(painel).getByText('Informe o nome completo.')).toBeInTheDocument()
    await waitFor(() =>
      expect(within(painel).getByRole('textbox', { name: 'Nome completo' })).toHaveFocus(),
    )
    await user.type(within(painel).getByRole('textbox', { name: 'CPF' }), '11111111111')
    await user.click(within(painel).getByRole('button', { name: 'Enviar convite' }))
    expect(within(painel).getByText('Informe um CPF válido.')).toBeInTheDocument()

    await user.type(within(painel).getByRole('textbox', { name: 'Nome completo' }), 'Carla Nunes')
    await user.clear(within(painel).getByRole('textbox', { name: 'CPF' }))
    await user.type(within(painel).getByRole('textbox', { name: 'CPF' }), '52998224725')
    await user.type(
      within(painel).getByRole('textbox', { name: 'E-mail' }),
      'carla.nunes@exemplo.com.br',
    )
    await user.click(within(painel).getByRole('combobox', { name: 'Perfil' }))
    await user.click(await screen.findByRole('option', { name: 'Operador' }))
    await user.type(within(painel).getByRole('textbox', { name: 'Alçada' }), '1500000')
    await user.click(within(painel).getByRole('button', { name: 'Enviar convite' }))
    await autorizar(user)

    const t = await tabela()
    const linha = await within(t).findByRole('row', { name: /Carla Nunes/ })
    expect(within(linha).getByText('Convite enviado')).toBeInTheDocument()
    expect(within(linha).getByText('Operador')).toBeInTheDocument()
  })

  it('H12.2-c edita o perfil e bloqueia e desbloqueia, e tudo vai para o histórico', async () => {
    const user = userEvent.setup()
    render(<App />)
    const t = await tabela()
    await user.click(within(t).getByRole('button', { name: 'Editar Rafael Mendes' }))
    const painel = await screen.findByRole('dialog', { name: 'Editar usuário' })
    await user.click(within(painel).getByRole('combobox', { name: 'Perfil' }))
    await user.click(await screen.findByRole('option', { name: 'Operador' }))
    await user.click(within(painel).getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(() =>
      expect(
        within(screen.getByRole('table', { name: 'Usuários da conta' })).getByRole('row', {
          name: /Rafael Mendes.*Operador/,
        }),
      ).toBeInTheDocument(),
    )

    await user.click(screen.getByRole('button', { name: 'Bloquear Luciana Prado' }))
    const confirma = await screen.findByRole('alertdialog')
    await user.click(within(confirma).getByRole('button', { name: 'Sim, bloquear' }))
    await waitFor(() =>
      expect(
        within(screen.getByRole('table', { name: 'Usuários da conta' })).getByRole('row', {
          name: /Luciana Prado.*Bloqueado/,
        }),
      ).toBeInTheDocument(),
    )
    await user.click(screen.getByRole('button', { name: 'Desbloquear Luciana Prado' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Sim, desbloquear',
      }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Desbloquear Luciana Prado' })).toBeNull(),
    )

    await user.click(screen.getByRole('tab', { name: 'Histórico' }))
    const h = await screen.findByRole('table', { name: /Histórico de acessos/ })
    expect(await within(h).findAllByText('Luciana Prado')).not.toHaveLength(0)
    expect(within(h).getByText('Rafael Mendes', { exact: false })).toBeInTheDocument()
  })

  it('H12.2-d mostra a matriz de permissões por perfil, só leitura', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await tabela()
    await user.click(screen.getByRole('tab', { name: 'Perfis' }))
    const t = await screen.findByRole('table', { name: 'Permissões do perfil Administrador' })
    for (const nome of ['Área', 'Consultar', 'Incluir', 'Aprovar', 'Administrar'])
      expect(within(t).getByRole('columnheader', { name: nome })).toBeInTheDocument()
    expect(within(t).getByRole('row', { name: /Gestão de acessos/ })).toBeInTheDocument()
    expect(within(t).getAllByText('Sim').length).toBeGreaterThan(0)
    expect(screen.getByRole('table', { name: 'Permissões do perfil Consulta' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H12.2-e mostra o histórico do mais recente para o mais antigo', async () => {
    const user = userEvent.setup()
    render(<App />)
    await tabela()
    await user.click(screen.getByRole('tab', { name: 'Histórico' }))
    const h = await screen.findByRole('table', { name: /Histórico de acessos/ })
    const linhas = within(h).getAllByRole('row').slice(1)
    expect(linhas[0]).toHaveTextContent('Convidou o usuário')
    expect(linhas[0]).toHaveTextContent('Helena Barros')
    expect(linhas[0]).toHaveTextContent('Marina Duarte')
    expect(linhas.at(-1)).toHaveTextContent('Luciana Prado')
  })

  it('H12.2-e com "Ocultar valores", o histórico não mostra alçadas', async () => {
    setHideValues(true)
    const user = userEvent.setup()
    render(<App />)
    await tabela()
    await user.click(screen.getByRole('tab', { name: 'Histórico' }))
    const h = await screen.findByRole('table', { name: /Histórico de acessos/ })
    expect(h).toHaveTextContent('Alterou a alçada para R$ •••')
    expect(h).not.toHaveTextContent('25.000,00')
    setHideValues(false)
  })

  it('H12.2-f não deixa o usuário logado bloquear a si mesmo', async () => {
    render(<App />)
    const t = await tabela()
    const botao = within(t).getByRole('button', { name: /Bloquear Marina Duarte/ })
    expect(botao).toBeDisabled()
    expect(botao).toHaveAccessibleName(/não pode bloquear o seu próprio acesso/)
    expect(screen.getByText('Você não pode bloquear o seu próprio acesso.')).toBeInTheDocument()
  })
})
