// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setHideValues } from '@/components/data/hideValues'
import { Toaster } from '@/components/feedback/Toaster'
import { chooseAccount, demoUser, startSession } from '@/servicos'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { limitesRoutes } from './LimitesRoutes'
import { percentualUsado, usoDiurno, usoNoturno } from './periodos'
import { lerDinheiro, mascararDinheiro } from './valor'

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
        children: [limitesRoutes],
      },
    ],
    { initialEntries: ['/banco/limites'] },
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

async function ajustar(user: Usuario, tipo: string, centavos: string) {
  await user.click(await screen.findByRole('button', { name: `Ajustar limite de ${tipo}` }))
  const painel = await screen.findByRole('dialog', { name: `Ajustar limite de ${tipo}` })
  const campo = within(painel).getByRole('textbox', { name: 'Novo limite diurno' })
  await user.clear(campo)
  await user.type(campo, centavos)
  await user.click(within(painel).getByRole('button', { name: 'Continuar' }))
  await autorizar(user)
}

const regiao = (nome: string) => screen.findByRole('region', { name: nome })

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount('atlas')
})
afterEach(() => {
  setHideValues(false)
  sessionStorage.clear()
  localStorage.clear()
})

describe('H12.1 regras de cálculo', () => {
  it('H12.1-a usado é total menos disponível e o noturno é 20% do diurno', () => {
    const limite = { total: 50_000, disponivel: 28_171, cadastrados: 1, naoCadastrados: 1 }
    expect(usoDiurno(limite)).toMatchObject({ usado: 21_829, percentual: 44 })
    expect(usoNoturno(limite)).toEqual({
      total: 10_000,
      usado: 0,
      disponivel: 10_000,
      percentual: 0,
    })
    expect(percentualUsado(0, 0)).toBe(0)
  })

  it('H12.1-b máscara e leitura do valor em reais', () => {
    expect(mascararDinheiro('6000000')).toBe('60.000,00')
    expect(mascararDinheiro('5')).toBe('0,05')
    expect(lerDinheiro('60.000,00')).toBe(60_000)
  })
})

describe('H12.1 Limites', () => {
  it('H12.1-a mostra por tipo o total, usado e disponível, diurno e noturno, com barra de uso', async () => {
    const { container } = render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Limites' })).toBeVisible()
    expect(screen.getByRole('navigation', { name: 'Você está em' })).toHaveTextContent('Início')
    expect(screen.getByRole('radio', { name: 'Pessoa jurídica' })).toBeChecked()
    for (const tipo of ['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras']) {
      expect(await regiao(tipo)).toBeVisible()
    }
    const pix = await regiao('Pix')
    expect(within(pix).getByRole('heading', { name: 'Diurno' })).toBeVisible()
    expect(within(pix).getByRole('heading', { name: 'Noturno' })).toBeVisible()
    expect(within(pix).getByText('R$ 50.000,00')).toBeVisible()
    expect(within(pix).getByText('R$ 21.829,00')).toBeVisible()
    expect(within(pix).getByText('R$ 28.171,00')).toBeVisible()
    expect(within(pix).getAllByText('R$ 10.000,00')).toHaveLength(2)
    expect(within(pix).getByText('44% usado')).toBeVisible()
    expect(within(pix).getByText('Máximo do pacote:', { exact: false })).toHaveTextContent(
      'R$ 100.000,00',
    )
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Pessoa física' }))
    const pf = await regiao('Pix')
    expect(within(pf).getByText('R$ 25.000,00')).toBeVisible()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H12.1-b ajusta o limite com senha e token e o novo valor aparece na hora', async () => {
    const user = userEvent.setup()
    render(<App />)
    await ajustar(user, 'Pix', '6000000')
    expect((await screen.findAllByText('Limite de Pix atualizado'))[0]).toBeVisible()
    const pix = await regiao('Pix')
    expect(within(pix).getByText('R$ 60.000,00')).toBeVisible()
    expect(within(pix).queryByText('Em análise')).toBeNull()
  })

  it('H12.1-b token recusado não muda o limite', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Ajustar limite de Pix' }))
    const painel = await screen.findByRole('dialog', { name: 'Ajustar limite de Pix' })
    const campo = within(painel).getByRole('textbox', { name: 'Novo limite diurno' })
    await user.clear(campo)
    await user.type(campo, '6000000')
    await user.click(within(painel).getByRole('button', { name: 'Continuar' }))
    await autorizar(user, '000000')
    expect(await screen.findByText(/Token inválido ou expirado/)).toBeVisible()
    await user.keyboard('{Escape}')
    expect(within(await regiao('Pix')).getByText('R$ 50.000,00')).toBeVisible()
  })

  it('H12.1-c pedido acima do máximo vai para análise e o limite não muda', async () => {
    const user = userEvent.setup()
    render(<App />)
    await ajustar(user, 'Pix', '15000000')
    expect((await screen.findAllByText('Pedido de aumento enviado para análise'))[0]).toBeVisible()
    const pix = await regiao('Pix')
    expect(within(pix).getByText('Em análise')).toBeVisible()
    expect(within(pix).getByText(/Pedido de aumento em análise/)).toHaveTextContent('R$ 150.000,00')
    expect(within(pix).getByText('R$ 50.000,00')).toBeVisible()
  })

  it('H12.1-d mostra as faixas e muda o início do noturno com aviso de sucesso', async () => {
    const user = userEvent.setup()
    render(<App />)
    const horarios = await screen.findByRole('region', { name: 'Horários' })
    expect(within(horarios).getByText('6h às 18h59')).toBeVisible()
    expect(within(horarios).getByText('19h às 5h59')).toBeVisible()
    expect(within(horarios).getByRole('radio', { name: '19h' })).toBeChecked()
    await user.click(within(horarios).getByRole('radio', { name: '21h' }))
    expect((await screen.findAllByText('Noturno passa a começar às 21h'))[0]).toBeVisible()
    expect(await within(horarios).findByText('6h às 20h59')).toBeVisible()
    expect(within(horarios).getByText('21h às 5h59')).toBeVisible()
    expect(within(horarios).getByRole('radio', { name: '21h' })).toBeChecked()
  })

  it('H12.1-e ocultar valores esconde todos os valores', async () => {
    setHideValues(true)
    const { container } = render(<App />)
    await regiao('Pix')
    expect(container.textContent).not.toMatch(/R\$\s?\d/)
    expect(screen.getAllByLabelText('Valor oculto').length).toBeGreaterThan(10)
  })
})
