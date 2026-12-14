// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Toaster } from '@/components/feedback/Toaster'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { chooseAccount, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { servicos } from '@/servicos'
import { HomePage } from './HomePage'
import { DEFAULT_LAYOUT, layoutKey, loadLayout, move } from './layout'

function App() {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <BrandProvider>
            <Toaster>
              <Link to="/outra">Ir para outra tela</Link>
              <Outlet />
            </Toaster>
          </BrandProvider>
        ),
        children: [
          { path: 'banco', element: <HomePage /> },
          { path: 'outra', element: <p>Outra tela</p> },
        ],
      },
    ],
    { initialEntries: ['/banco'] },
  )
  return <RouterProvider router={router} />
}

const card = (name: string) => screen.getByRole('region', { name })
const order = () =>
  screen
    .getAllByRole('region')
    .map((r) => r.querySelector('h2 > span')?.textContent ?? '')
    .filter(Boolean)

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount('atlas')
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

async function ready() {
  render(<App />)
  await screen.findByText('Pagos')
}

async function organize(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Organizar tela' }))
}

describe('E4 Home e painel de widgets', () => {
  it('H4.9-a esqueleto antes dos dados', () => {
    render(<App />)
    expect(screen.getByText('Carregando a Home…')).toBeInTheDocument()
  })

  it('H4.1-a widgets do Figma, todos pequenos, sem violações', async () => {
    const { container } = render(<App />)
    await screen.findByText('Pagos')
    expect(order()).toEqual([
      'Extrato',
      'Pagar',
      'Cartão da empresa',
      'Cobrança',
      'Multicontas',
      'Limites',
      'Transferir',
      'Pix',
      'Aprovações',
    ])
    expect(within(card('Extrato')).getAllByText('Entradas').length).toBeGreaterThan(0)
    expect(within(card('Extrato')).queryByText(/^Hoje/)).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H4.1-b seta leva à área e H4.1-c filtro muda os números', async () => {
    const user = userEvent.setup()
    await ready()
    expect(within(card('Extrato')).getByRole('link', { name: 'Abrir Extrato' })).toHaveAttribute(
      'href',
      '/banco/extrato',
    )
    const extrato = card('Extrato')
    const totais = () => [...extrato.querySelectorAll('dd')].map((item) => item.textContent)
    const semana = totais()
    await user.click(within(extrato).getByRole('radio', { name: 'Últimos 30 dias' }))
    expect(totais()).not.toEqual(semana)
  })

  it('P00c-c insere um lançamento pelo serviço e atualiza o extrato na mesma tela', async () => {
    await ready()
    const extrato = card('Extrato')
    const totais = () => [...extrato.querySelectorAll('dd')].map((item) => item.textContent)
    const antes = totais()

    await act(async () => {
      await servicos.lancamentos.registrar({
        conta: 'atlas',
        lancamento: {
          data: new Date().toISOString(),
          canal: 'TED',
          tipo: 'TED recebida',
          contraparte: 'Oficina Horizonte Dourado',
          valor: 1234,
          status: 'efetivado',
        },
      })
    })

    await waitFor(() => expect(totais()).not.toEqual(antes))
  })

  it('H12.10 o card Multicontas mostra o saldo e a quantidade de contas do serviço', async () => {
    await ready()
    const consolidado = await servicos.multicontas.consolidado({ usuario: demoUser.id })
    const cartao = card('Multicontas')
    const texto = (rotulo: string) =>
      within(cartao).getByText(rotulo).closest('div')?.querySelector('dd')?.textContent ?? ''
    const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    const limpo = (s: string) => s.replace(/\s/g, ' ')
    expect(texto('Total de contas')).toBe(String(consolidado.quantidadeContas))
    expect(consolidado.quantidadeContas).toBe(3)
    expect(limpo(texto('Saldo total'))).toBe(limpo(moeda.format(consolidado.saldoTotal)))
  })

  it('H4.2 banner do cartão usa o cartão da marca', async () => {
    await ready()
    const banner = card('Cartão da empresa')
    expect(within(banner).getByRole('img')).toBeInTheDocument()
    expect(within(banner).getByRole('link', { name: 'Peça o seu' })).toBeInTheDocument()
  })

  it('H4.3 controles só aparecem organizando', async () => {
    const user = userEvent.setup()
    await ready()
    expect(screen.queryByRole('button', { name: 'Mover o card Extrato' })).not.toBeInTheDocument()
    await organize(user)
    expect(screen.getByRole('button', { name: 'Mover o card Extrato' })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Tamanho do card Extrato' })).toBeInTheDocument()
    for (const name of ['Salvar', 'Cancelar', 'Adicionar widget', 'Resetar'])
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
  })

  it('H4.4 mover muda a ordem (lista sem buracos)', () => {
    const ids = DEFAULT_LAYOUT.items.map((i) => i.id)
    const next = move(ids, 1, 0)
    expect(next.slice(0, 3)).toEqual(['pagar', 'extrato', 'banner-cartao'])
    expect(next).toHaveLength(ids.length)
  })

  it('H4.5 altura muda o conteúdo, largura pelo lápis e limite por widget', async () => {
    const user = userEvent.setup()
    await ready()
    await organize(user)
    const tamanho = (nome: string) =>
      screen.getByRole('radiogroup', { name: `Tamanho do card ${nome}` })
    await user.click(within(tamanho('Extrato')).getByRole('radio', { name: 'Médio' }))
    expect(within(card('Extrato')).getByText(/^Hoje/)).toBeInTheDocument()
    expect(within(card('Extrato')).queryByText(/^Ontem/)).not.toBeInTheDocument()
    await user.click(within(tamanho('Extrato')).getByRole('radio', { name: 'Grande' }))
    expect(within(card('Extrato')).getByText(/^Ontem/)).toBeInTheDocument()
    await user.click(within(tamanho('Cobrança')).getByRole('radio', { name: 'Grande' }))
    expect(within(card('Cobrança')).getByText('Posição da carteira')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mudar a largura do card Extrato' }))
    await user.click(await screen.findByRole('radio', { name: '2 colunas' }))
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    const saved = Object.keys(localStorage).find((k) => k.startsWith('ib:home-layout:'))!
    expect(loadLayout(saved).items[0]).toEqual({ id: 'extrato', w: 2, h: 3 })

    await organize(user)
    expect(
      within(tamanho('Cartão da empresa')).getByRole('radio', { name: 'Médio' }),
    ).toBeDisabled()
  })

  it('H4.6 tirar leva à galeria, adicionar entra no fim e galeria vazia avisa', async () => {
    const user = userEvent.setup()
    await ready()
    await organize(user)
    await user.click(screen.getByRole('button', { name: 'Adicionar widget' }))
    expect(await screen.findByText('Todos os widgets já estão na sua Home')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Tirar o card Pix da Home' }))
    expect(screen.queryByRole('region', { name: 'Pix' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Adicionar widget' }))
    await user.click(await screen.findByRole('button', { name: 'Pix' }))
    await waitFor(() => expect(order().at(-1)).toBe('Pix'))
  })

  it('H4.7 salvar guarda, cancelar desfaz e resetar volta ao original', async () => {
    const user = userEvent.setup()
    await ready()
    await organize(user)
    await user.click(screen.getByRole('button', { name: 'Tirar o card Pix da Home' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(card('Pix')).toBeInTheDocument()

    await organize(user)
    await user.click(screen.getByRole('button', { name: 'Tirar o card Pix da Home' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Home salva')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mover o card Extrato' })).not.toBeInTheDocument()
    const saved = Object.keys(localStorage).find((k) => k.startsWith('ib:home-layout:'))!
    expect(loadLayout(saved).items.map((i) => i.id)).not.toContain('pix')

    await organize(user)
    await user.click(screen.getByRole('button', { name: 'Resetar' }))
    await user.click(await screen.findByRole('button', { name: 'Sim, voltar ao original' }))
    expect(card('Pix')).toBeInTheDocument()
  })

  it('H4.7 chaves separadas por marca e usuário; dado inválido cai no padrão', () => {
    expect(layoutKey('a', 'u1')).not.toBe(layoutKey('b', 'u1'))
    expect(layoutKey('a', 'u1')).not.toBe(layoutKey('a', 'u2'))
    localStorage.setItem('x', '{"version":1,"items":[{"id":"nada","w":9,"h":1}]}')
    expect(loadLayout('x')).toEqual(DEFAULT_LAYOUT)
  })

  it('H4.3 sair organizando sem salvar pergunta se quer salvar', async () => {
    const user = userEvent.setup()
    await ready()
    await organize(user)
    await user.click(screen.getByRole('button', { name: 'Tirar o card Pix da Home' }))
    await user.click(screen.getByRole('link', { name: 'Ir para outra tela' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Salvar as mudanças da Home?' })
    await user.click(within(dialog).getByRole('button', { name: 'Sair sem salvar' }))
    expect(await screen.findByText('Outra tela')).toBeInTheDocument()
  })

  it('H4.9-b widget sem dados mostra a versão vazia', async () => {
    act(() => chooseAccount('atelie-verde'))
    render(<App />)
    expect(await screen.findByText('Nenhum boleto emitido')).toBeInTheDocument()
    expect(screen.getByText('Nada para aprovar')).toBeInTheDocument()
  })
})
