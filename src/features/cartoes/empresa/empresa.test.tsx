// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { chooseAccount, demoUser, startSession } from '@/servicos'
import { Toaster } from '@/components/feedback/Toaster'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { cartoesRoutes } from '../CartoesRoutes'

function App() {
  const router = createMemoryRouter([{ path: '/banco', children: [cartoesRoutes] }], {
    initialEntries: ['/banco/cartoes'],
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

const tabela = () => screen.findByRole('table', { name: 'Cartões da empresa' })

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

describe('H10.1 Visão master dos cartões', () => {
  it('H10.1-a mostra o resumo e os 6 cartões, cada um com link para o detalhe', async () => {
    const { container } = render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Cartões' })).toBeVisible()
    const t = await tabela()
    const resumo = screen.getByRole('region', { name: 'Resumo dos cartões' })
    for (const nome of ['Limite total', 'Usado', 'Disponível', 'Fatura atual'])
      expect(within(resumo).getByText(nome)).toBeInTheDocument()
    expect(within(resumo).getByText(/Vence em \d{2}\/\d{2}\/\d{4}/)).toBeInTheDocument()
    expect(within(t).getAllByRole('row')).toHaveLength(7)
    const link = within(t).getByRole('link', { name: 'Ver cartão final 4821, Marina Duarte' })
    expect(link).toHaveAttribute('href', '/banco/cartoes/cartao/cartao-1')
    expect(within(t).getByText('Bloqueado')).toBeInTheDocument()
    expect(within(t).getAllByText('A caminho').length).toBeGreaterThan(0)
    expect(within(t).queryByText(/\d{4} \d{4} \d{4}/)).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H10.1-b busca pelo portador e filtra por situação, com "Limpar filtros" no vazio', async () => {
    const user = userEvent.setup()
    render(<App />)
    await tabela()
    await user.type(screen.getByRole('searchbox', { name: /Buscar cartão/ }), 'rafael')
    await waitFor(() => expect(screen.queryByText('Marina Duarte')).not.toBeInTheDocument())
    expect(screen.getByText('Rafael Mendes')).toBeInTheDocument()

    await user.clear(screen.getByRole('searchbox', { name: /Buscar cartão/ }))
    await user.type(screen.getByRole('searchbox', { name: /Buscar cartão/ }), 'zzzz')
    expect(await screen.findByText('Nenhum cartão encontrado')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(await tabela()).toBeInTheDocument()
    expect(screen.getByText('Marina Duarte')).toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'Situação' }))
    await user.click(await screen.findByRole('option', { name: 'Bloqueado' }))
    await waitFor(() => expect(screen.queryByText('Marina Duarte')).not.toBeInTheDocument())
    expect(screen.getByText('Carlos Nunes')).toBeInTheDocument()
  })

  it('H10.1-c mostra as etapas do cartão a caminho, com a atual marcada', async () => {
    render(<App />)
    const bloco = await screen.findByRole('region', { name: 'Cartão a caminho' })
    expect(within(bloco).getByText('Helena Barros')).toBeInTheDocument()
    const etapas = within(bloco).getByRole('list', { name: 'Etapas da entrega do cartão' })
    for (const e of ['Pedido', 'Produção', 'Enviado', 'Entregue'])
      expect(within(etapas).getByText(new RegExp(e))).toBeInTheDocument()
    expect(
      within(etapas)
        .getByText(/Enviado/)
        .closest('li'),
    ).toHaveAttribute('aria-current', 'step')
  })
})

describe('H10.5 Limite por cartão', () => {
  it('H10.5-a cartão cancelado ou a caminho não ajusta o limite', async () => {
    render(<App />)
    const t = await tabela()
    expect(
      within(t).getByRole('button', { name: /Ajustar limite \(indisponível\).*final 3017/ }),
    ).toBeDisabled()
    expect(
      within(t).getByRole('button', { name: 'Ajustar limite do cartão final 4821, Marina Duarte' }),
    ).toBeEnabled()
  })

  it('H10.5-b ajusta o limite com token e a lista mostra o novo valor', async () => {
    const user = userEvent.setup()
    render(<App />)
    const t = await tabela()
    await user.click(
      within(t).getByRole('button', { name: 'Ajustar limite do cartão final 4821, Marina Duarte' }),
    )
    const painel = await screen.findByRole('dialog', { name: 'Ajustar limite' })
    const campo = within(painel).getByRole('textbox', { name: 'Novo limite' })
    await user.clear(campo)
    await user.type(campo, '55000')
    expect(campo).toHaveValue('550,00')
    await user.clear(campo)
    await user.type(campo, '5500000')
    expect(campo).toHaveValue('55.000,00')
    await user.click(within(painel).getByRole('button', { name: 'Confirmar novo limite' }))
    await autorizar(user)
    expect(await screen.findByText('Limite atualizado')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Ajustar limite' })).not.toBeInTheDocument()
    const linha = within(await tabela())
      .getByText('Marina Duarte')
      .closest('tr')
    expect(linha).toHaveTextContent(/55\.000,00/)
  })

  it('H10.5-c soma acima do limite total mostra o erro do serviço no campo', async () => {
    const user = userEvent.setup()
    render(<App />)
    const t = await tabela()
    await user.click(
      within(t).getByRole('button', { name: 'Ajustar limite do cartão final 4821, Marina Duarte' }),
    )
    const painel = await screen.findByRole('dialog', { name: 'Ajustar limite' })
    const campo = within(painel).getByRole('textbox', { name: 'Novo limite' })
    await user.clear(campo)
    await user.type(campo, '20000000')
    await user.click(within(painel).getByRole('button', { name: 'Confirmar novo limite' }))
    await autorizar(user)
    expect(
      (await within(painel).findAllByText(/passa do limite total da empresa/)).length,
    ).toBeGreaterThan(0)
    expect(campo).toHaveAttribute('aria-invalid', 'true')
  })
})
