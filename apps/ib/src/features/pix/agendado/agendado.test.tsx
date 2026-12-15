// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { addDays } from 'date-fns'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { chooseAccount, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { readPix, resetPix, type PixAgendamento } from '@/demo/pix'
import { pixRoutes } from '../PixRoutes'
import {
  ativos,
  atualizarAgendamento,
  diaBR,
  emDia,
  enviosDe,
  maskValor,
  proximaData,
  pularEnvio,
  resumoAgenda,
  toDia,
} from './agenda'

const atlas = demoUser.contas[0]

function App({ start = '/banco/pix/agendado' }: { start?: string }) {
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

const ag = (p: Partial<PixAgendamento>): PixAgendamento => ({
  id: 'x',
  contatoNome: 'Fulano',
  chave: null,
  valor: 100,
  data: '2026-01-31',
  recorrencia: 'mensal',
  status: 'ativo',
  ...p,
})

async function autorizar(user: ReturnType<typeof userEvent.setup>, token = '123456') {
  const senha = await screen.findByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = within(senha).getAllByRole('button', { name: /^\d ou \d$/ })[0]
  for (let i = 0; i < 6; i++) await user.click(tecla)
  await user.click(within(senha).getByRole('button', { name: 'Confirmar' }))
  const dialog = await screen.findByRole('dialog', { name: 'Autenticação' })
  await user.click(within(dialog).getByRole('textbox', { name: 'Número 1 de 6' }))
  await user.keyboard(token)
  await user.click(within(dialog).getByRole('button', { name: 'Autenticar' }))
}

describe('E6 Pix · H6.9 regras do agendamento', () => {
  it('próxima data: semanal soma 7 dias, mensal ajusta o fim do mês, única não tem', () => {
    expect(proximaData('2026-12-28', 'semanal')).toBe('2027-01-04')
    expect(proximaData('2026-01-31', 'mensal')).toBe('2026-02-28')
    expect(proximaData('2026-01-31', 'unica')).toBeNull()
  })

  it('mensal do dia 31 volta ao 31 depois de um mês curto', () => {
    expect(enviosDe(ag({ data: '2027-01-31' }), { n: 4 })).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
    ])
    expect(enviosDe(ag({ data: '2027-02-28', diaDoMes: 31 } as never), { n: 2 })).toEqual([
      '2027-02-28',
      '2027-03-31',
    ])
  })

  it('recorrência com data passada anda até o próximo envio; total ignora o passado', () => {
    const now = new Date(2026, 0, 20)
    expect(emDia(ag({ data: '2026-01-05', recorrencia: 'semanal' }), now).data).toBe('2026-01-26')
    const d = readPix(atlas.id)!
    const dados = {
      ...d,
      agendamentos: [ag({ id: 'u', data: '2026-01-10', recorrencia: 'unica', valor: 7 })],
    }
    expect(resumoAgenda(dados, now)).toMatchObject({ envios: 0, total: 0 })
  })

  it('recorrência que passou da data final sai dos ativos', () => {
    const now = new Date(2026, 0, 21)
    const d = readPix(atlas.id)!
    const dados = {
      ...d,
      agendamentos: [ag({ data: '2026-01-05', recorrencia: 'semanal', ate: '2026-01-20' })],
    }
    expect(ativos(dados, now)).toEqual([])
  })

  it('editar sem data final apaga a que havia', async () => {
    const a = readPix(atlas.id)!.agendamentos.find((x) => x.recorrencia === 'mensal')!
    await atualizarAgendamento(atlas.id, a.id, { ate: '2030-01-01', descricao: 'x' })
    await atualizarAgendamento(atlas.id, a.id, { ate: undefined, descricao: undefined })
    const salvo = readPix(atlas.id)!.agendamentos.find((x) => x.id === a.id)!
    expect(salvo.ate).toBeUndefined()
    expect(salvo.descricao).toBeUndefined()
  })

  it('envios respeitam a data final', () => {
    expect(
      enviosDe(ag({ data: '2026-01-05', recorrencia: 'semanal', ate: '2026-01-20' }), { n: 9 }),
    ).toEqual(['2026-01-05', '2026-01-12', '2026-01-19'])
  })

  it('total do período soma cada envio dos próximos 30 dias', () => {
    const now = new Date(2026, 0, 1)
    const d = readPix(atlas.id)!
    const dados = {
      ...d,
      agendamentos: [
        ag({ id: 'a', data: '2026-01-02', recorrencia: 'semanal', valor: 10 }),
        ag({ id: 'b', data: '2026-01-10', recorrencia: 'unica', valor: 5 }),
        ag({ id: 'c', data: '2026-01-10', recorrencia: 'unica', valor: 999, status: 'cancelado' }),
      ],
    }
    // semanal: 02, 09, 16, 23, 30 de janeiro = 5 envios
    expect(resumoAgenda(dados, now)).toEqual({ ativos: 2, recorrencias: 1, envios: 6, total: 55 })
  })

  it('máscara do valor entra pelos centavos', () => {
    expect(maskValor('123456')).toBe('1.234,56')
    expect(maskValor('5')).toBe('0,05')
    expect(maskValor('abc')).toBe('')
  })

  it('editar e pular envio gravam e voltam após recarregar', async () => {
    const a = readPix(atlas.id)!.agendamentos.find((x) => x.recorrencia === 'mensal')!
    await atualizarAgendamento(atlas.id, a.id, { valor: 10.005, descricao: '' })
    let salvo = readPix(atlas.id)!.agendamentos.find((x) => x.id === a.id)!
    expect(salvo.valor).toBe(10.01)
    expect(salvo.descricao).toBeUndefined()

    expect(await pularEnvio(atlas.id, a.id)).toEqual({ seguinte: proximaData(a.data, 'mensal') })
    salvo = readPix(atlas.id)!.agendamentos.find((x) => x.id === a.id)!
    expect(salvo.data).toBe(proximaData(a.data, 'mensal'))
    expect(salvo.status).toBe('ativo')

    // Último envio da recorrência: pular cancela tudo.
    await atualizarAgendamento(atlas.id, a.id, { ate: salvo.data })
    expect(await pularEnvio(atlas.id, a.id)).toEqual({ seguinte: null })
    expect(readPix(atlas.id)!.agendamentos.find((x) => x.id === a.id)!.status).toBe('cancelado')
  })
})

describe('E6 Pix · H6.9 Pix agendado', () => {
  it('H6.9-a lista os ativos do mais próximo ao mais distante, com total do período', async () => {
    const { container } = render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Pix agendado' })).toBeInTheDocument()
    const tabela = screen.getByRole('table', { name: /Pix agendados, do mais próximo/ })
    const linhas = within(tabela).getAllByRole('row').slice(1)
    const ativos = readPix(atlas.id)!
      .agendamentos.filter((a) => a.status === 'ativo')
      .sort((a, b) => a.data.localeCompare(b.data))
    expect(linhas).toHaveLength(ativos.length)
    ativos.forEach((a, i) => {
      expect(within(linhas[i]).getByText(a.contatoNome)).toBeInTheDocument()
      expect(within(linhas[i]).getByText(diaBR(a.data))).toBeInTheDocument()
    })
    expect(screen.getByText('Total dos próximos 30 dias')).toBeInTheDocument()
    expect(screen.getByText('Semanal')).toBeInTheDocument()
    expect(screen.getByText('Única')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.9-b agenda um Pix mensal para um contato, com senha e token', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Agendar Pix' }))
    const sheet = await screen.findByRole('dialog', { name: 'Agendar Pix' })
    await user.click(within(sheet).getByRole('combobox', { name: 'Contato' }))
    await user.click(await within(sheet).findByRole('option', { name: 'Papelaria Ponto Certo' }))
    await user.type(within(sheet).getByRole('textbox', { name: 'Valor' }), '25000')
    await user.click(within(sheet).getByRole('radio', { name: 'Mensal' }))
    const data = toDia(addDays(new Date(), 4))
    await user.type(
      within(sheet).getByRole('textbox', { name: 'Primeiro envio' }),
      diaBR(data).replace(/\//g, ''),
    )
    await user.click(within(sheet).getByRole('button', { name: 'Continuar' }))
    expect(await within(sheet).findByText('Revise o agendamento')).toBeInTheDocument()
    await user.click(within(sheet).getByRole('button', { name: 'Confirmar agendamento' }))
    await autorizar(user)

    const novo = readPix(atlas.id)!.agendamentos.find(
      (a) => a.contatoNome === 'Papelaria Ponto Certo',
    )
    expect(novo).toMatchObject({ valor: 250, data, recorrencia: 'mensal', status: 'ativo' })
    const tabela = await screen.findByRole('table', { name: /Pix agendados/ })
    expect(within(tabela).getByText('Papelaria Ponto Certo')).toBeInTheDocument()
  })

  it('H6.9-b data de hoje ou passada é recusada; chave inválida também', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Agendar Pix' }))
    const sheet = await screen.findByRole('dialog', { name: 'Agendar Pix' })
    await user.click(within(sheet).getByRole('radio', { name: 'Uma chave Pix' }))
    await user.type(within(sheet).getByRole('textbox', { name: 'Chave Pix' }), 'nao-e-chave')
    await user.type(within(sheet).getByRole('textbox', { name: 'Valor' }), '100')
    await user.type(
      within(sheet).getByRole('textbox', { name: 'Data do envio' }),
      diaBR(toDia(new Date())).replace(/\//g, ''),
    )
    await user.click(within(sheet).getByRole('button', { name: 'Continuar' }))
    expect(within(sheet).getByText('Chave Pix inválida')).toBeInTheDocument()
    expect(within(sheet).getByText(/Data passada ou de hoje/)).toBeInTheDocument()
    expect(within(sheet).queryByText('Revise o agendamento')).not.toBeInTheDocument()
  })

  it('H6.9-c cancela só o próximo envio de uma recorrência, com confirmação', async () => {
    const user = userEvent.setup()
    render(<App />)
    const a = readPix(atlas.id)!.agendamentos.find((x) => x.recorrencia === 'semanal')!
    await user.click(
      screen.getByRole('button', {
        name: `Ver detalhes do Pix para ${a.contatoNome} em ${diaBR(a.data)}`,
      }),
    )
    const sheet = await screen.findByRole('dialog', { name: 'Detalhes do Pix agendado' })
    await user.click(within(sheet).getByRole('button', { name: 'Cancelar este envio' }))
    const confirma = await screen.findByRole('alertdialog', { name: 'Cancelar só este envio?' })
    await user.click(within(confirma).getByRole('button', { name: 'Sim, cancelar' }))
    const salvo = readPix(atlas.id)!.agendamentos.find((x) => x.id === a.id)!
    expect(salvo).toMatchObject({ status: 'ativo', data: proximaData(a.data, 'semanal') })
  })

  it('H6.9-c cancela a recorrência inteira e ela vai para Cancelados (H6.9-e)', async () => {
    const user = userEvent.setup()
    render(<App />)
    const a = readPix(atlas.id)!.agendamentos.find((x) => x.recorrencia === 'mensal')!
    await user.click(
      screen.getByRole('button', {
        name: `Ver detalhes do Pix para ${a.contatoNome} em ${diaBR(a.data)}`,
      }),
    )
    const sheet = await screen.findByRole('dialog', { name: 'Detalhes do Pix agendado' })
    await user.click(within(sheet).getByRole('button', { name: 'Cancelar recorrência' }))
    const confirma = await screen.findByRole('alertdialog', {
      name: 'Cancelar a recorrência inteira?',
    })
    await user.click(within(confirma).getByRole('button', { name: 'Sim, cancelar todos' }))
    expect(readPix(atlas.id)!.agendamentos.find((x) => x.id === a.id)!.status).toBe('cancelado')

    const agendados = screen.getByRole('tabpanel', { name: /Agendados/ })
    expect(within(agendados).queryByText(a.contatoNome)).not.toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: /Cancelados/ }))
    const cancelados = screen.getByRole('tabpanel', { name: /Cancelados/ })
    expect(within(cancelados).getByText(a.contatoNome)).toBeInTheDocument()
  })

  it('H6.9-f edita um agendamento com senha e token', async () => {
    const user = userEvent.setup()
    render(<App />)
    const a = readPix(atlas.id)!.agendamentos.find((x) => x.recorrencia === 'unica')!
    await user.click(
      screen.getByRole('button', {
        name: `Ver detalhes do Pix para ${a.contatoNome} em ${diaBR(a.data)}`,
      }),
    )
    const det = await screen.findByRole('dialog', { name: 'Detalhes do Pix agendado' })
    await user.click(within(det).getByRole('button', { name: 'Editar' }))
    const sheet = await screen.findByRole('dialog', { name: 'Editar agendamento' })
    const valor = within(sheet).getByRole('textbox', { name: 'Valor' })
    await user.clear(valor)
    await user.type(valor, '777')
    await user.click(within(sheet).getByRole('button', { name: 'Continuar' }))
    await user.click(await within(sheet).findByRole('button', { name: 'Confirmar alteração' }))
    await autorizar(user)
    expect(readPix(atlas.id)!.agendamentos.find((x) => x.id === a.id)!.valor).toBe(7.77)
  })

  it('H6.9-d sem agendamentos mostra "Nenhum Pix agendado" e o botão para agendar', () => {
    localStorage.setItem(
      `ib:pix:${atlas.id}`,
      JSON.stringify({ v: 1, data: { ...readPix(atlas.id)!, agendamentos: [] } }),
    )
    render(<App />)
    expect(screen.getByText('Nenhum Pix agendado')).toBeInTheDocument()
    const vazio = screen.getByRole('tabpanel', { name: /Agendados/ })
    expect(within(vazio).getByRole('button', { name: 'Agendar Pix' })).toBeInTheDocument()
  })

  it('ocultar valores esconde os valores da tela', () => {
    localStorage.setItem('ib:hide-values', '1')
    render(<App />)
    expect(screen.queryByText(/R\$ \d/)).not.toBeInTheDocument()
  })
})
