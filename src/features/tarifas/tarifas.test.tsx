// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Toaster } from '@/components/feedback/Toaster'
import { chooseAccount, demoUser, servicos, startSession } from '@/servicos'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@/theme/BrandProvider'
import { tarifasRoutes } from './TarifasRoutes'
import { consultarCobradasNoMes, correspondeBusca, textoGratuitas } from './tarifas'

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
        children: [tarifasRoutes],
      },
    ],
    { initialEntries: ['/banco/tarifas'] },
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

describe('H12.8 Tarifas', () => {
  it('H12.8-a mostra o pacote e a tabela de tarifas avulsas', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Tarifas' })).toBeVisible()
    const trilha = screen.getByRole('navigation', { name: 'Você está em' })
    expect(within(trilha).getByRole('link', { name: 'Início' })).toBeVisible()
    expect(await screen.findByText('Pacote Empresa Essencial')).toBeVisible()
    expect(screen.getByText('O que inclui')).toBeVisible()
    const tabela = await screen.findByRole('table', { name: 'Tarifas avulsas' })
    for (const nome of ['Serviço', 'Valor por uso', 'Gratuitas por mês']) {
      expect(within(tabela).getByRole('columnheader', { name: new RegExp(nome) })).toBeVisible()
    }
    for (const servico of [
      'TED',
      'Boleto emitido',
      'Boleto pago (recebido)',
      'Pix pessoa jurídica',
      'Saque',
      'Segunda via de cartão',
    ]) {
      expect(within(tabela).getByRole('cell', { name: servico })).toBeVisible()
    }
    expect(within(tabela).getByText('Não tem')).toBeVisible()
    expect(within(tabela).getByText('5 por mês')).toBeVisible()
  })

  it('H12.8-b a busca ignora acento e maiúsculas e tem estado vazio com "Limpar busca"', async () => {
    const user = userEvent.setup()
    render(<App />)
    const tabela = await screen.findByRole('table', { name: 'Tarifas avulsas' })
    const busca = screen.getByRole('searchbox', { name: 'Buscar serviço' })
    await user.type(busca, 'PIX PESSOA JURIDICA')
    expect(within(tabela).getAllByRole('row')).toHaveLength(2)
    expect(within(tabela).getByRole('cell', { name: 'Pix pessoa jurídica' })).toBeVisible()

    await user.clear(busca)
    await user.type(busca, 'xyz')
    const vazio = await screen.findByRole('status')
    expect(within(vazio).getByText('Nenhum serviço encontrado')).toBeVisible()
    await user.click(within(vazio).getByRole('button', { name: 'Limpar busca' }))
    expect(await screen.findByRole('table', { name: 'Tarifas avulsas' })).toBeVisible()
  })

  it('H12.8-b a função de busca e o texto das gratuitas', () => {
    const ted = { id: 'ted', servico: 'Segunda via de cartão', valor: 25, gratuitas: 0 }
    expect(correspondeBusca(ted, 'SEGUNDA VIA')).toBe(true)
    expect(correspondeBusca(ted, 'cartao')).toBe(true)
    expect(correspondeBusca(ted, 'saque')).toBe(false)
    expect(textoGratuitas(0)).toBe('Não tem')
    expect(textoGratuitas(2)).toBe('2 por mês')
  })

  it('H12.8-c o bloco "Cobradas neste mês" mostra a lista com total ou o estado vazio', async () => {
    render(<App />)
    const bloco = await screen.findByRole('region', { name: 'Cobradas neste mês' })
    const total = await within(bloco).findByText(
      /Total cobrado no mês|Nenhuma tarifa cobrada neste mês/,
    )
    expect(total).toBeVisible()
  })

  it('H12.8-d não tem violações de acessibilidade', async () => {
    const { container } = render(<App />)
    await screen.findByRole('table', { name: 'Tarifas avulsas' })
    await within(await screen.findByRole('region', { name: 'Cobradas neste mês' })).findByText(
      /Total cobrado no mês|Nenhuma tarifa cobrada neste mês/,
    )
    expect(await axeViolations(container)).toEqual([])
  })

  it('H12.8 soma as tarifas do mês de todas as páginas, não só das primeiras 100', async () => {
    const hoje = new Date()
    const dia = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`
    const antes = await consultarCobradasNoMes('atlas', hoje)
    for (let i = 0; i < 120; i++) {
      await servicos.lancamentos.registrar({
        conta: 'atlas',
        lancamento: {
          id: `tarifa-teste-${i}`,
          data: dia,
          canal: 'Tarifa',
          tipo: 'Tarifa',
          contraparte: 'Tarifa de teste',
          valor: -1,
          status: 'efetivado',
        },
      })
    }
    const depois = await consultarCobradasNoMes('atlas', hoje)
    expect(depois.itens).toHaveLength(antes.itens.length + 120)
    expect(depois.total).toBeCloseTo(antes.total + 120, 2)
  })
})
