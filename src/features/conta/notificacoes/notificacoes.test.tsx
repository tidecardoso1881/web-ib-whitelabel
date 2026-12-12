// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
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
        children: [
          contaRoutes,
          { path: 'extrato', element: <p>Tela do extrato</p> },
          { path: 'aprovacoes', element: <p>Tela das aprovações</p> },
        ],
      },
    ],
    { initialEntries: ['/banco/conta/notificacoes'] },
  )
  return (
    <BrandProvider>
      <Toaster>
        <main>
          <RouterProvider router={router} />
        </main>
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
})

async function abrir() {
  const user = userEvent.setup()
  render(<App />)
  await screen.findByRole('heading', { level: 1, name: 'Notificações' })
  await screen.findByRole('list', { name: 'Notificações' })
  return user
}

const itens = () =>
  within(screen.getByRole('list', { name: 'Notificações' })).getAllByRole('listitem')

describe('H12.7 Notificações', () => {
  it('H12.7-a a lista mostra tipo, título, mensagem, data e o estado de cada aviso', async () => {
    await abrir()
    expect(itens()).toHaveLength(6)
    const primeiro = itens()[0]
    expect(within(primeiro).getByText('Aprovações')).toBeTruthy()
    expect(within(primeiro).getByText('Pagamento aguarda aprovação')).toBeTruthy()
    expect(within(primeiro).getByText(/Confira os dados/)).toBeTruthy()
    expect(within(primeiro).getByText('Nova')).toBeTruthy()
    expect(within(itens()[3]).getByText('Lida')).toBeTruthy()
    expect(screen.getByText('3 notificações não lidas')).toBeTruthy()
  })

  it('H12.7-b filtrar por Não lidas e por tipo muda a lista', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('radio', { name: 'Não lidas' }))
    await screen.findByText('Pagamento aguarda aprovação')
    expect(itens()).toHaveLength(3)
    await user.click(screen.getByRole('radio', { name: 'Segurança' }))
    expect(await screen.findByText('Novo acesso à conta')).toBeTruthy()
    expect(itens()).toHaveLength(1)
    await user.click(screen.getByRole('radio', { name: 'Avisos' }))
    expect(await screen.findByText('Feriado bancário')).toBeTruthy()
    expect(itens()).toHaveLength(2)
    await user.click(screen.getByRole('radio', { name: 'Todas' }))
    await screen.findByText('Pix recebido')
    expect(itens()).toHaveLength(6)
  })

  it('H12.7-c marcar uma ou todas como lidas diminui o número de não lidas', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Marcar como lida: Pix recebido' }))
    expect(await screen.findByText('2 notificações não lidas')).toBeTruthy()
    await user.click(screen.getByRole('checkbox', { name: 'Selecionar tudo' }))
    await user.click(screen.getByRole('button', { name: 'Marcar como lidas' }))
    expect(await screen.findByText('0 notificações não lidas')).toBeTruthy()
    expect(screen.queryByText('Nova')).toBeNull()
  })

  it('H12.7-d limpar pede confirmação, tira as selecionadas e a lista vazia mostra o estado vazio', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('checkbox', { name: 'Selecionar: Feriado bancário' }))
    await user.click(screen.getByRole('button', { name: 'Limpar' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).getByText('Limpar a notificação selecionada?')).toBeTruthy()
    await user.click(within(dialogo).getByRole('button', { name: 'Sim, limpar' }))
    await screen.findByText('Notificação limpa')
    expect(screen.queryByText('Feriado bancário')).toBeNull()
    expect(itens()).toHaveLength(5)

    await user.click(screen.getByRole('checkbox', { name: 'Selecionar tudo' }))
    await user.click(screen.getByRole('button', { name: 'Limpar' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sim, limpar' }),
    )
    expect(await screen.findByText('Você não tem notificações')).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Notificações' })).toBeNull()
  })

  it('H12.7-e "Abrir" leva à tela do aviso e só aparece com destino', async () => {
    const user = await abrir()
    expect(screen.queryByRole('button', { name: 'Abrir: Feriado bancário' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Abrir: Pix recebido' }))
    expect(await screen.findByText('Tela do extrato')).toBeTruthy()
  })

  it('H12.7-a a tela não tem violações de acessibilidade', async () => {
    await abrir()
    expect(await axeViolations(document.body)).toEqual([])
  })
})
