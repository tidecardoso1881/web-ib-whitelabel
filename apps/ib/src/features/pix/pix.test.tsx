// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { lerAprovacoes } from '@/demo/aprovacoes'
import { chooseAccount, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import {
  addChave,
  agendarPix,
  atualizarAgendamento,
  cancelarAgendamento,
  criarCobranca,
  readPix,
  registrarEnvio,
  removeChave,
  resetPix,
} from '@/demo/pix'
import { parseBrCode } from './lib/brcode'
import { pixRoutes } from './PixRoutes'

const atlas = demoUser.contas[0]

function App({ start = '/banco/pix' }: { start?: string }) {
  const router = createMemoryRouter(
    [
      { path: '/banco', children: [pixRoutes, { path: '*', element: <p>Outra área</p> }] },
      { path: '/banco/em-breve/:area', element: <p>Em breve</p> },
    ],
    { initialEntries: [start] },
  )
  return (
    <BrandProvider>
      <RouterProvider router={router} />
    </BrandProvider>
  )
}

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount(atlas.id)
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  resetPix(atlas.id)
})

describe('E6 Pix · H6.1 Tela inicial', () => {
  it('P28 mantém os dados iniciais e permite repetir uma consulta que falhou', async () => {
    localStorage.setItem('ib:servicos-falha', 'pix')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Pix' })).toBeInTheDocument()
    const repetir = await screen.findByRole('button', { name: 'Tentar de novo' })
    localStorage.removeItem('ib:servicos-falha')
    await userEvent.click(repetir)
    expect(await screen.findByRole('heading', { level: 1, name: 'Pix' })).toBeInTheDocument()
  })

  it('H6.1-a mostra atalhos, enviar, chaves, contatos, fluxo, resumo, aprovações e limites', async () => {
    const { container } = render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Pix' })).toBeInTheDocument()
    const atalhos = screen.getByRole('navigation', { name: 'Atalhos do Pix' })
    for (const nome of [
      'Receber Pix',
      'Enviar Pix',
      'Pix automático',
      'Enviar por planilha',
      'Minhas chaves',
      'Favorecidos cadastrados',
      'Limites da conta',
      'Extrato Pix',
    ])
      expect(within(atalhos).getByRole('button', { name: nome })).toBeInTheDocument()
    const pendentes = lerAprovacoes(atlas.id).filter((p) => p.status === 'pendente').length
    expect(
      within(atalhos).getByRole('button', { name: `Aprovações, ${pendentes} pendentes` }),
    ).toBeInTheDocument()
    expect(within(atalhos).getByRole('button', { name: 'Organizar atalhos' })).toBeEnabled()
    for (const titulo of [
      'Enviar',
      'Minhas chaves',
      'Contatos recorrentes',
      'Fluxo de caixa Pix',
      'Resumo das transações',
      'Aprovações',
      'Limites disponíveis',
    ])
      expect(screen.getByRole('heading', { level: 2, name: titulo })).toBeInTheDocument()
    expect(screen.getByText(atlas.cnpj)).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.1-b atalhos levam às telas do Pix', async () => {
    render(<App />)
    // Só as telas fora desta rodada são checadas como "Em breve": as features trocam os stubs.
    await userEvent.click(screen.getByRole('button', { name: 'Enviar por planilha' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Enviar por planilha' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Em breve nesta demonstração')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Pix' }))
    // Pix Automático (Bacen) é outro produto, não abre o Pix agendado.
    await userEvent.click(screen.getByRole('button', { name: 'Pix automático' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pix automático' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Em breve nesta demonstração')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Pix' }))
    await userEvent.click(screen.getByRole('button', { name: 'Minhas chaves' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Minhas chaves' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Pix' }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar com chave Pix' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pagar com Pix' }),
    ).toBeInTheDocument()
  })

  it('H6.1-c contatos recorrentes: os 10 que mais receberam, com enviar Pix', () => {
    render(<App />)
    const tabela = screen.getByRole('table')
    expect(within(tabela).getAllByRole('row')).toHaveLength(11)
    expect(
      within(tabela).getByRole('link', {
        name: 'Enviar Pix para Café do Vale Indústria e Comércio Ltda.',
      }),
    ).toHaveAttribute('href', '/banco/pix/pagar?contato=c1')
  })

  it('H6.1-d busca de favorecido acha por nome e sem acento', async () => {
    render(<App />)
    await userEvent.type(screen.getByRole('searchbox', { name: /Buscar favorecido/ }), 'clinica')
    const achados = screen.getByRole('list', { name: 'Favorecidos encontrados' })
    expect(within(achados).getByRole('link', { name: /Clínica Vida Plena/ })).toHaveAttribute(
      'href',
      '/banco/pix/pagar?contato=c4',
    )
  })

  it('H6.1-e mostra o que as outras telas gravaram (chave nova, Pix enviado)', async () => {
    addChave(atlas.id, { tipo: 'aleatoria', valor: '11111111-2222-4333-8444-555555555555' })
    render(<App />)
    expect(screen.getByText('11111111-2222-4333-8444-555555555555')).toBeInTheDocument()
  })

  it('H6.1-f ocultar valores esconde os valores da tela', () => {
    localStorage.setItem('ib:hide-values', '1')
    render(<App />)
    expect(screen.queryByText(/R\$ \d/)).not.toBeInTheDocument()
  })
})

describe('E6 Pix · dados compartilhados', () => {
  it('ações gravam e voltam após recarregar', () => {
    const k = addChave(atlas.id, { tipo: 'email', valor: 'novo@atlas.exemplo.com.br' })
    expect(readPix(atlas.id)!.chaves.some((c) => c.id === k.id)).toBe(true)
    removeChave(atlas.id, k.id)
    expect(readPix(atlas.id)!.chaves.some((c) => c.id === k.id)).toBe(false)

    const antes = readPix(atlas.id)!.limites.pj.disponivel
    const t = registrarEnvio(atlas.id, { contraparte: 'Fulano', valor: 100, contatoId: 'c1' })
    const depois = readPix(atlas.id)!
    expect(depois.transacoes[0].id).toBe(t.id)
    expect(depois.limites.pj.disponivel).toBe(antes - 100)
    expect(t.endToEndId).toMatch(/^E\d{20}/)

    const a = agendarPix(atlas.id, {
      contatoNome: 'Fulano',
      chave: null,
      valor: 50,
      data: '2030-01-01',
      recorrencia: 'mensal',
    })
    expect(
      atualizarAgendamento(atlas.id, a.id, { data: '2030-02-01', valor: 75.555 }),
    ).toMatchObject({
      data: '2030-02-01',
      valor: 75.56,
      status: 'ativo',
    })
    cancelarAgendamento(atlas.id, a.id)
    expect(atualizarAgendamento(atlas.id, a.id, { valor: 1 })).toBeNull()
    expect(readPix(atlas.id)!.agendamentos.find((x) => x.id === a.id)?.status).toBe('cancelado')

    const chave = readPix(atlas.id)!.chaves[0]
    const q = criarCobranca(atlas.id, { chave, valor: 250, descricao: 'Teste' })!
    expect(parseBrCode(q.payload)?.valor).toBe(250)
  })

  it('dado inválido no navegador volta ao inicial sem erro', () => {
    localStorage.setItem(`ib:pix:${atlas.id}`, '{quebrado')
    expect(readPix(atlas.id)!.chaves).toHaveLength(3)
    localStorage.setItem(`ib:pix:${atlas.id}`, JSON.stringify({ v: 999, data: {} }))
    expect(readPix(atlas.id)!.contatos.length).toBeGreaterThan(0)
  })
})

describe('E6 Pix · busca por documento', () => {
  it('H6.1-d acha o favorecido pelo CNPJ com máscara', async () => {
    render(<App />)
    await userEvent.type(
      screen.getByRole('searchbox', { name: /Buscar favorecido/ }),
      '98.765.432/0001',
    )
    const achados = screen.getByRole('list', { name: 'Favorecidos encontrados' })
    expect(within(achados).getByRole('link', { name: /Café do Vale/ })).toBeInTheDocument()
  })

  it('dado salvo pela metade volta ao inicial', () => {
    localStorage.setItem(
      `ib:pix:${atlas.id}`,
      JSON.stringify({
        v: 1,
        data: {
          chaves: [],
          contatos: [],
          transacoes: [],
          agendamentos: [],
          cobrancas: [],
          limites: {},
        },
      }),
    )
    expect(readPix(atlas.id)!.limites.pj.total).toBeGreaterThan(0)
  })
})
