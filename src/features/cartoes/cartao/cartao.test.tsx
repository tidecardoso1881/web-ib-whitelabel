// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { Toaster } from '@/components/feedback/Toaster'
import { chooseAccount, demoUser, startSession } from '@/servicos'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { cartoesRoutes } from '../CartoesRoutes'

function App({ id }: { id: string }) {
  const router = createMemoryRouter([{ path: '/banco', children: [cartoesRoutes] }], {
    initialEntries: [`/banco/cartoes/cartao/${id}`],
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
  chooseAccount('atlas')
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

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

const titulo = (nome: string) => screen.findByRole('heading', { level: 1, name: nome })

describe('H10.2 Cartão e compras', () => {
  it('H10.2-a mostra o desenho, limite, gasto e as compras agrupadas por dia, sem violações', async () => {
    const { container } = render(<App id="cartao-1" />)
    expect(await titulo('Cartão final 4821')).toBeVisible()
    const trilha = screen.getByRole('navigation', { name: 'Você está em' })
    expect(within(trilha).getByText('Cartões')).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /Cartão físico final 4821 de Marina Duarte/ }),
    ).toBeVisible()
    expect(screen.getByText('Limite')).toBeInTheDocument()
    expect(screen.getByText('Gasto do mês')).toBeInTheDocument()
    expect(await screen.findAllByText(/Total do dia/)).not.toHaveLength(0)
    expect(screen.queryByText(/\d{4} \d{4} \d{4}/)).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H10.2-a cartão a caminho mostra as etapas no lugar das compras', async () => {
    render(<App id="cartao-5" />)
    expect(await titulo('Cartão final 3017')).toBeVisible()
    expect(await screen.findByRole('list', { name: 'Etapas da entrega do cartão' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Compras' })).not.toBeInTheDocument()
  })

  it('H10.2-a cartão inexistente mostra "Não encontramos esse cartão" com volta a Cartões', async () => {
    render(<App id="cartao-99" />)
    expect(await screen.findByText('Não encontramos esse cartão')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Voltar para Cartões' })).toHaveAttribute(
      'href',
      '/banco/cartoes',
    )
  })

  it('H10.2-b filtra por período e categoria e mostra o vazio com "Limpar filtros"', async () => {
    const user = userEvent.setup()
    render(<App id="cartao-1" />)
    await screen.findAllByText(/Total do dia/)
    await user.click(screen.getByRole('radio', { name: 'Mês anterior' }))
    await user.click(screen.getByRole('combobox', { name: 'Categoria' }))
    await user.click(await screen.findByRole('option', { name: 'Serviços' }))
    expect(await screen.findByText('Nenhuma compra encontrada')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect((await screen.findAllByText(/Total do dia/)).length).toBeGreaterThan(0)
    expect(screen.queryByText('Nenhuma compra encontrada')).not.toBeInTheDocument()
  })
})

describe('H10.3 Bloquear cartão', () => {
  it('H10.3-a bloqueia com token, vira Bloqueado e avisa', async () => {
    const user = userEvent.setup()
    render(<App id="cartao-1" />)
    await titulo('Cartão final 4821')
    await user.click(await screen.findByRole('button', { name: 'Bloquear' }))
    await autorizar(user)
    expect(await screen.findByRole('button', { name: 'Desbloquear' })).toBeVisible()
    expect(screen.getAllByText('Bloqueado').length).toBeGreaterThan(0)
    expect(await screen.findByText('Cartão bloqueado')).toBeVisible()
  })

  it('H10.3-b desbloqueia com token e volta a Ativo', async () => {
    const user = userEvent.setup()
    render(<App id="cartao-4" />)
    await user.click(await screen.findByRole('button', { name: 'Desbloquear' }))
    await autorizar(user)
    expect(await screen.findByRole('button', { name: 'Bloquear' })).toBeVisible()
    expect(screen.getAllByText('Ativo').length).toBeGreaterThan(0)
  })
})

describe('H10.4 Cancelar cartão', () => {
  it('H10.4-a cancela em dois passos com token e pede segunda via', async () => {
    const user = userEvent.setup()
    render(<App id="cartao-1" />)
    await user.click(await screen.findByRole('button', { name: 'Cancelar cartão' }))
    const passo1 = await screen.findByRole('dialog', { name: 'Cancelar cartão' })
    expect(within(passo1).getByRole('button', { name: 'Continuar' })).toBeDisabled()
    await user.click(within(passo1).getByRole('radio', { name: 'Perda' }))
    await user.click(within(passo1).getByRole('button', { name: 'Continuar' }))
    const passo2 = await screen.findByRole('dialog', { name: 'Tem certeza que deseja cancelar?' })
    await user.click(within(passo2).getByRole('button', { name: 'Sim, cancelar cartão' }))
    await autorizar(user)
    expect(await screen.findByRole('button', { name: 'Pedir segunda via' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Bloquear' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar cartão' })).not.toBeInTheDocument()
    expect(screen.getByText('Perda')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Pedir segunda via' }))
    await waitFor(() =>
      expect(screen.getByRole('list', { name: 'Etapas da entrega do cartão' })).toBeVisible(),
    )
    expect(screen.getAllByText('A caminho').length).toBeGreaterThan(0)
  })
})
