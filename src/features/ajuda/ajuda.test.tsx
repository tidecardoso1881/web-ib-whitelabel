// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Toaster } from '@/components/feedback/Toaster'
import { chooseAccount, demoUser, startSession } from '@/servicos'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { ajudaRoutes } from './AjudaRoutes'

function App() {
  const router = createMemoryRouter(
    [{ path: '/banco', children: [{ index: true, element: <p>Tela inicial</p> }, ajudaRoutes] }],
    { initialEntries: ['/banco/ajuda'] },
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
  const tela = render(<App />)
  await screen.findByRole('heading', { level: 1, name: 'Ajuda' })
  await screen.findByRole('heading', { level: 2, name: 'Pix' })
  return { user, ...tela }
}

describe('H12.9 Ajuda', () => {
  it('H12.9-a mostra a busca, a trilha e as 6 categorias com 4 perguntas em sanfona', async () => {
    const { container } = await abrir()
    expect(screen.getByRole('searchbox', { name: 'Buscar na Ajuda' })).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Você está em' }).textContent).toContain('Início')
    const nomes = ['Pix', 'Transferências', 'Cobrança', 'Cartões', 'Crédito', 'Acesso e segurança']
    for (const nome of nomes) {
      const secao = screen.getByRole('region', { name: nome })
      expect(within(secao).getByRole('heading', { level: 2, name: nome })).toBeTruthy()
      expect(within(secao).getAllByRole('button', { expanded: false })).toHaveLength(4)
    }
    expect(screen.queryByRole('link', { name: 'Ajuda' })).toBeNull()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H12.9-b buscar sem acento e sem maiúsculas filtra, destaca o termo e some com as categorias sem resultado', async () => {
    const { user } = await abrir()
    await user.type(screen.getByRole('searchbox', { name: 'Buscar na Ajuda' }), 'TOKEN')
    expect(await screen.findByText('1 pergunta encontrada')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Acesso e segurança' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 2, name: 'Pix' })).toBeNull()
    const marcas = Array.from(document.querySelectorAll('mark')).map((m) => m.textContent)
    expect(marcas.length).toBeGreaterThan(0)
    expect(marcas.every((t) => t?.toLowerCase() === 'token')).toBe(true)

    await user.clear(screen.getByRole('searchbox', { name: 'Buscar na Ajuda' }))
    await user.type(screen.getByRole('searchbox', { name: 'Buscar na Ajuda' }), 'ate que horas')
    expect(await screen.findByRole('heading', { level: 2, name: 'Transferências' })).toBeTruthy()

    await user.clear(screen.getByRole('searchbox', { name: 'Buscar na Ajuda' }))
    await user.type(screen.getByRole('searchbox', { name: 'Buscar na Ajuda' }), 'xyzabc')
    expect(await screen.findByText('Nenhuma pergunta encontrada')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Falar com o atendimento' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 2, name: 'Pix' })).toBeNull()
  })

  it('H12.9-c avaliar uma resposta mostra o agradecimento, marca a escolha e guarda depois de recarregar', async () => {
    const { user, unmount } = await abrir()
    await user.click(screen.getByRole('button', { name: 'Qual é o limite do Pix à noite?' }))
    const secao = screen.getByRole('region', { name: 'Pix' })
    await user.click(within(secao).getByRole('button', { name: 'Ajudou' }))
    expect(await within(secao).findByText('Obrigado pela avaliação')).toBeTruthy()
    expect(within(secao).getByText('Você marcou: Ajudou')).toBeTruthy()
    expect(within(secao).getByRole('button', { name: 'Ajudou' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(
      within(secao).getByRole('button', { name: 'Não ajudou' }).getAttribute('aria-pressed'),
    ).toBe('false')

    await user.click(within(secao).getByRole('button', { name: 'Não ajudou' }))
    expect(await within(secao).findByText('Você marcou: Não ajudou')).toBeTruthy()

    unmount()
    cleanup()
    const outra = await abrir()
    await outra.user.click(screen.getByRole('button', { name: 'Qual é o limite do Pix à noite?' }))
    expect(await screen.findByText('Você marcou: Não ajudou')).toBeTruthy()
  })

  it('H12.9-d o bloco de atendimento mostra telefones, horário e o chat em breve', async () => {
    await abrir()
    const bloco = screen.getByRole('region', { name: 'Atendimento' })
    expect(await within(bloco).findByText('(11) 4000-1234')).toBeTruthy()
    expect(within(bloco).getByText('0800 000 1234')).toBeTruthy()
    expect(within(bloco).getByText(/Segunda a sexta/)).toBeTruthy()
    expect(within(bloco).getByText('Em breve nesta demonstração')).toBeTruthy()
    expect(within(bloco).getByText('Chat com o atendimento')).toBeTruthy()
  })
})
