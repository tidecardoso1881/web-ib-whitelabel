import { servicos } from '@/servicos'
// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { addDays, format } from 'date-fns'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { setHideValues } from '@ib/ui/data/hideValues'
import { ajustarLimite } from '@/demo/limites'
import { chooseAccount, startSession } from '@/demo/session'
import {
  agendarPix,
  lerPixSalvo,
  cancelarAgendamento,
  readPix,
  resetPix,
  valorDisponivelDevolucao,
} from '@/demo/pix'
import { demoUser } from '@/demo/usuarios'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { pixRoutes } from '../PixRoutes'
import { agruparPorDia, filtrar, linhasDoExtrato } from './extrato'
import { MOTIVO_OUTRO_MAX, validarDevolucao } from '../devolver/devolucao'

const atlas = demoUser.contas[0]

function App({ start }: { start: string }) {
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

// O Select (Radix) rola até a opção marcada e o jsdom não tem essa função.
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
  setHideValues(false)
  resetPix(atlas.id)
})

const recebido = () => readPix(atlas.id)!.transacoes.find((t) => t.direcao === 'recebido')!
const amanha = () => format(addDays(new Date(), 1), 'yyyy-MM-dd')
const agendar = (
  contatoNome = 'Café do Vale',
  valor = 120,
  recorrencia: 'unica' | 'mensal' = 'unica',
) => agendarPix(atlas.id, { contatoNome, chave: null, valor, data: amanha(), recorrencia })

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

describe('regras do extrato', () => {
  it('agrupa por dia, do mais recente ao mais antigo, com o total do dia', async () => {
    const linhas = linhasDoExtrato(await servicos.pix.painel({ conta: atlas.id }))
    const grupos = agruparPorDia(linhas)
    const dias = grupos.map((g) => g.dia)
    expect(dias).toEqual([...dias].sort().reverse())
    for (const g of grupos) {
      const soma = g.linhas.reduce((s, l) => s + Math.round(l.valor * 100), 0) / 100
      expect(g.total).toBe(soma)
    }
  })

  it('agendamento cancelado não entra; ativo entra como futuro e vence o filtro de período', async () => {
    const a = agendar('Fornecedor Beta')
    const periodo = { preset: '7' as const, from: new Date(), to: new Date() }
    const com = filtrar(linhasDoExtrato(await servicos.pix.painel({ conta: atlas.id })), {
      periodo,
      busca: '',
    })
    expect(com.some((l) => l.id.startsWith(`${a.id}:`) && l.tipo === 'agendado')).toBe(true)
    cancelarAgendamento(atlas.id, a.id)
    const sem = linhasDoExtrato(await servicos.pix.painel({ conta: atlas.id }))
    expect(sem.some((l) => l.id.startsWith(`${a.id}:`))).toBe(false)
  })

  it('a busca ignora acento e maiúsculas', async () => {
    const periodo = { preset: '30' as const }
    const linhas = linhasDoExtrato(await servicos.pix.painel({ conta: atlas.id }))
    const nome = linhas[0].nome
    const achou = filtrar(linhas, { periodo, busca: nome.toUpperCase() })
    expect(achou.some((l) => l.nome === nome)).toBe(true)
  })

  it('valida o valor e o motivo da devolução', () => {
    const base = {
      parte: 'parcial' as const,
      valorTexto: '',
      disponivel: 100,
      motivo: '',
      outro: '',
    }
    expect(validarDevolucao(base)).toEqual({
      valor: 'Digite um valor maior que zero',
      motivo: 'Escolha um motivo',
    })
    expect(
      validarDevolucao({ ...base, valorTexto: '10001', motivo: 'valor-errado' }).valor,
    ).toMatch(/passa do disponível/)
    expect(validarDevolucao({ ...base, valorTexto: '10000', motivo: 'valor-errado' })).toEqual({})
    expect(validarDevolucao({ ...base, parte: 'total', motivo: 'outro' }).outro).toBe(
      'Conte o motivo',
    )
    expect(
      validarDevolucao({
        ...base,
        parte: 'total',
        motivo: 'outro',
        outro: 'x'.repeat(MOTIVO_OUTRO_MAX + 1),
      }).outro,
    ).toMatch(/até 140/)
  })
})

describe('H6.7 Extrato Pix', () => {
  it('H6.7-a trilha e lista agrupada por dia com o total do dia', async () => {
    const { container } = render(<App start="/banco/pix/extrato" />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Extrato Pix' }),
    ).toBeInTheDocument()
    const trilha = screen.getByRole('navigation', { name: 'Você está em' })
    expect(trilha).toHaveTextContent('Início')
    expect(trilha).toHaveTextContent('Pix')
    expect(trilha).toHaveTextContent('Extrato Pix')
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Total do dia/).length).toBeGreaterThan(0)
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.7-b as abas separam recebidos, enviados e agendados', async () => {
    const user = userEvent.setup()
    agendar('Fornecedor Beta', 80, 'mensal')
    render(<App start="/banco/pix/extrato" />)
    await screen.findByRole('heading', { level: 1, name: 'Extrato Pix' })
    await user.click(screen.getByRole('tab', { name: /^Recebidos/ }))
    expect(screen.queryByText('Pix enviado')).not.toBeInTheDocument()
    expect(screen.getAllByText('Pix recebido').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('tab', { name: /^Enviados/ }))
    expect(screen.queryByText('Pix recebido')).not.toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: /^Agendados/ }))
    expect(screen.getAllByText('Fornecedor Beta').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Recorrente').length).toBeGreaterThan(0)
    expect(screen.queryByText('Pix recebido')).not.toBeInTheDocument()
  })

  it('H6.7-c a busca ajusta a lista e, sem resultado, "Limpar filtros" volta tudo', async () => {
    const user = userEvent.setup()
    render(<App start="/banco/pix/extrato" />)
    await screen.findByRole('heading', { level: 1, name: 'Extrato Pix' })
    await user.type(
      screen.getByRole('searchbox', { name: 'Buscar por nome ou chave' }),
      'zzzz-nada',
    )
    expect(await screen.findByText('Nenhum Pix encontrado')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(screen.queryByText('Nenhum Pix encontrado')).not.toBeInTheDocument()
    expect(screen.getAllByText(/Total do dia/).length).toBeGreaterThan(0)
  })

  it('H6.7-d linha realizada abre o comprovante e Pix recebido tem "Devolver"', async () => {
    render(<App start="/banco/pix/extrato" />)
    await screen.findByRole('heading', { level: 1, name: 'Extrato Pix' })
    const r = recebido()
    const comprovante = screen
      .getAllByRole('link', { name: /^Ver comprovante: Pix recebido/ })
      .find((a) => a.getAttribute('href') === `/banco/comprovante/${encodeURIComponent(r.id)}`)
    expect(comprovante).toBeTruthy()
    const devolver = screen
      .getAllByRole('link', { name: /^Devolver Pix recebido/ })
      .find((a) => a.getAttribute('href') === `/banco/pix/devolver/${encodeURIComponent(r.id)}`)
    expect(devolver).toBeTruthy()
  })

  it('P02c-a toda linha realizada tem o ícone de comprovante e, no recebido, ele vem antes de "Devolver"', async () => {
    render(<App start="/banco/pix/extrato" />)
    await screen.findByRole('heading', { level: 1, name: 'Extrato Pix' })
    const links = screen.getAllByRole('link', { name: /^Ver comprovante: / })
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      expect(link.querySelector('svg')).not.toBeNull()
      expect(link.textContent).toBe('')
    }
    const r = recebido()
    const comprovante = links.find(
      (a) => a.getAttribute('href') === `/banco/comprovante/${encodeURIComponent(r.id)}`,
    )!
    const devolver = screen
      .getAllByRole('link', { name: /^Devolver Pix recebido/ })
      .find((a) => a.getAttribute('href') === `/banco/pix/devolver/${encodeURIComponent(r.id)}`)!
    expect(comprovante.compareDocumentPosition(devolver) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
    // Uma linha tem um só link de comprovante (a linha em si deixou de ser link).
    expect(
      comprovante.closest('li')?.querySelectorAll('a[href^="/banco/comprovante/"]'),
    ).toHaveLength(1)
  })

  it('P02c-b linha agendada não tem ícone de comprovante', async () => {
    const user = userEvent.setup()
    agendar('Café do Vale')
    render(<App start="/banco/pix/extrato" />)
    await screen.findByRole('heading', { level: 1, name: 'Extrato Pix' })
    await user.click(screen.getByRole('tab', { name: /^Agendados/ }))
    expect((await screen.findAllByText('Café do Vale')).length).toBeGreaterThan(0)
    expect(screen.queryAllByRole('link', { name: /^Ver comprovante: Pix agendado/ })).toHaveLength(
      0,
    )
    expect(screen.queryAllByRole('link', { name: /^Ver comprovante: / })).toHaveLength(0)
  })

  it('H6.7-e com "Ocultar valores" nenhum valor aparece', async () => {
    setHideValues(true)
    render(<App start="/banco/pix/extrato" />)
    await screen.findByRole('heading', { level: 1, name: 'Extrato Pix' })
    expect(screen.queryByText(/R\$\s*\d/)).not.toBeInTheDocument()
    expect(screen.getAllByLabelText('Valor oculto').length).toBeGreaterThan(0)
  })

  it('H6.7-f um agendamento cancelado não aparece mais no extrato', async () => {
    const user = userEvent.setup()
    const a = agendar('Fornecedor Gama')
    const { unmount } = render(<App start="/banco/pix/extrato" />)
    await user.click(await screen.findByRole('tab', { name: /^Agendados/ }))
    expect(screen.getByText('Fornecedor Gama')).toBeInTheDocument()
    unmount()
    cancelarAgendamento(atlas.id, a.id)
    render(<App start="/banco/pix/extrato" />)
    await user.click(await screen.findByRole('tab', { name: /^Agendados/ }))
    expect(screen.queryByText('Fornecedor Gama')).not.toBeInTheDocument()
  })
})

describe('H6.8 Devolver Pix', () => {
  it('H6.8-a abre com os dados do Pix e o valor que ainda pode ser devolvido', async () => {
    const r = recebido()
    const { container } = render(<App start={`/banco/pix/devolver/${r.id}`} />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Devolver Pix' }),
    ).toBeInTheDocument()
    expect(screen.getByText(r.contraparte)).toBeInTheDocument()
    expect(screen.getByText('Disponível para devolver')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.8-b devolução parcial com motivo e token mostra o comprovante', async () => {
    const user = userEvent.setup()
    const r = recebido()
    render(<App start={`/banco/pix/devolver/${r.id}`} />)
    await screen.findByRole('heading', { level: 1, name: 'Devolver Pix' })
    await user.click(screen.getByRole('radio', { name: 'Parte do valor' }))
    await user.type(screen.getByRole('textbox', { name: 'Valor a devolver' }), '1000')
    await user.click(screen.getByRole('combobox', { name: 'Motivo' }))
    await user.click(await screen.findByRole('option', { name: 'Valor errado' }))
    await user.click(screen.getByRole('button', { name: 'Devolver Pix' }))
    await autorizar(user)
    expect(await screen.findByText('Pix devolvido', { selector: 'h2' })).toBeInTheDocument()
    expect(valorDisponivelDevolucao(atlas.id, r.id)).toBe(Math.max(0, r.valor - 10))
  })

  it('H6.8-b valor acima do disponível e motivo "Outro" sem texto são recusados', async () => {
    const user = userEvent.setup()
    const r = recebido()
    render(<App start={`/banco/pix/devolver/${r.id}`} />)
    await screen.findByRole('heading', { level: 1, name: 'Devolver Pix' })
    await user.click(screen.getByRole('radio', { name: 'Parte do valor' }))
    await user.type(screen.getByRole('textbox', { name: 'Valor a devolver' }), '99999999')
    await user.click(screen.getByRole('combobox', { name: 'Motivo' }))
    await user.click(await screen.findByRole('option', { name: 'Outro' }))
    await user.click(screen.getByRole('button', { name: 'Devolver Pix' }))
    expect(await screen.findByText(/passa do disponível/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Conte o motivo' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.queryByRole('dialog', { name: 'Senha eletrônica' })).not.toBeInTheDocument()
  })

  it('H6.8-c depois de devolver tudo, o Extrato mostra "Pix devolvido" e o botão some', async () => {
    const user = userEvent.setup()
    const r = recebido()
    const { unmount } = render(<App start={`/banco/pix/devolver/${r.id}`} />)
    await screen.findByRole('heading', { level: 1, name: 'Devolver Pix' })
    await user.click(screen.getByRole('combobox', { name: 'Motivo' }))
    await user.click(await screen.findByRole('option', { name: 'Pagamento em duplicidade' }))
    await user.click(screen.getByRole('button', { name: 'Devolver Pix' }))
    await autorizar(user)
    await screen.findByText('Pix devolvido', { selector: 'h2' })
    unmount()

    render(<App start="/banco/pix/extrato" />)
    await screen.findByRole('heading', { level: 1, name: 'Extrato Pix' })
    expect(screen.getAllByText('Pix devolvido').length).toBeGreaterThan(0)
    await waitFor(() =>
      expect(
        screen
          .queryAllByRole('link', { name: /^Devolver Pix recebido/ })
          .some(
            (a) => a.getAttribute('href') === `/banco/pix/devolver/${encodeURIComponent(r.id)}`,
          ),
      ).toBe(false),
    )
    expect(valorDisponivelDevolucao(atlas.id, r.id)).toBe(0)
  })
})

describe('P02b retorno do Extrato e do Devolver', () => {
  /** Troca o Pix recebido da carga inicial por um grande, para passar da alçada. */
  function semearRecebidoGrande() {
    const salvo = lerPixSalvo(atlas.id)!
    const grande = {
      ...salvo.transacoes.find((x) => x.direcao === 'recebido')!,
      id: 'tgrande',
      valor: 60_000,
    }
    localStorage.setItem(
      `ib:pix:${atlas.id}`,
      JSON.stringify({ v: 1, data: { ...salvo, transacoes: [grande, ...salvo.transacoes] } }),
    )
    return grande
  }

  async function devolverTudo(user: ReturnType<typeof userEvent.setup>, id: string) {
    render(<App start={`/banco/pix/devolver/${id}`} />)
    await screen.findByRole('heading', { level: 1, name: 'Devolver Pix' })
    await user.click(screen.getByRole('combobox', { name: 'Motivo' }))
    await user.click(await screen.findByRole('option', { name: 'Valor errado' }))
    await user.click(screen.getByRole('button', { name: 'Devolver Pix' }))
    await autorizar(user)
  }

  it('H6.7-g com o recurso bloqueado, o "Devolver" ganha cadeado e aviso para o leitor de tela', async () => {
    localStorage.setItem(
      'ib:recursos-config',
      JSON.stringify({ versao: 1, bloqueados: ['pix.devolver'] }),
    )
    render(<App start="/banco/pix/extrato" />)
    await screen.findByRole('heading', { level: 1, name: 'Extrato Pix' })
    const links = screen.getAllByRole('link', {
      name: /^Devolver Pix recebido.*\(bloqueado na demonstração\)$/,
    })
    expect(links.length).toBeGreaterThan(0)
    expect(
      screen.queryByRole('link', { name: /^Devolver Pix recebido[^(]*$/ }),
    ).not.toBeInTheDocument()
  })

  it('H6.7-h um Pix semanal aparece uma vez por envio futuro e para na data final', async () => {
    const user = userEvent.setup()
    agendarPix(atlas.id, {
      contatoNome: 'Fornecedor Delta',
      chave: null,
      valor: 90,
      data: amanha(),
      recorrencia: 'semanal',
      ate: format(addDays(new Date(), 9), 'yyyy-MM-dd'),
    })
    render(<App start="/banco/pix/extrato" />)
    await user.click(await screen.findByRole('tab', { name: /^Agendados/ }))
    // Amanhã e daqui a 8 dias; o terceiro (daqui a 15) passa da data final.
    expect(screen.getAllByText('Fornecedor Delta')).toHaveLength(2)
    // A recorrência semanal da carga inicial, sem data final, mostra os 3 próximos envios.
    expect(screen.getAllByText('Larissa Almeida Oliveira')).toHaveLength(3)
  })

  it('H6.8-d fora do limite Pix a devolução não é gravada e mostra o erro', async () => {
    const user = userEvent.setup()
    const r = recebido()
    ajustarLimite(atlas.id, 'Pix', 1)
    await devolverTudo(user, r.id)
    expect(
      await screen.findByText('Valor acima do limite Pix disponível agora.'),
    ).toBeInTheDocument()
    expect(valorDisponivelDevolucao(atlas.id, r.id)).toBe(r.valor)
    expect(screen.queryByText('Pix devolvido', { selector: 'h2' })).not.toBeInTheDocument()
  })

  it('H6.8-d acima da alçada a devolução vai para Aprovações e não é gravada', async () => {
    const user = userEvent.setup()
    const grande = semearRecebidoGrande()
    ajustarLimite(atlas.id, 'Pix', 10_000_000)
    await devolverTudo(user, grande.id)
    expect(await screen.findByText('Enviado para aprovação')).toBeInTheDocument()
    expect(valorDisponivelDevolucao(atlas.id, grande.id)).toBe(60_000)
  })

  it('H6.8-e com "Ocultar valores" a ajuda e o erro do valor não mostram o número', async () => {
    const user = userEvent.setup()
    setHideValues(true)
    const r = recebido()
    render(<App start={`/banco/pix/devolver/${r.id}`} />)
    await screen.findByRole('heading', { level: 1, name: 'Devolver Pix' })
    await user.click(screen.getByRole('radio', { name: 'Parte do valor' }))
    expect(screen.getByText('Até o valor disponível')).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Valor a devolver' }), '99999999')
    await user.click(screen.getByRole('button', { name: 'Devolver Pix' }))
    expect(await screen.findByText('O valor passa do disponível')).toBeInTheDocument()
    expect(screen.queryByText(/R\$\s*\d/)).not.toBeInTheDocument()
  })

  it('H6.8-f um Pix recebido da Home (id "m2") abre a devolução e devolve', async () => {
    const user = userEvent.setup()
    render(<App start="/banco/pix/devolver/m2" />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Devolver Pix' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Comercial Sol Ltda.')).toBeInTheDocument()
    expect(screen.queryByText('Não encontramos esse Pix recebido')).not.toBeInTheDocument()
    expect(valorDisponivelDevolucao(atlas.id, 'm2')).toBe(3450)
    await user.click(screen.getByRole('combobox', { name: 'Motivo' }))
    await user.click(await screen.findByRole('option', { name: 'Valor errado' }))
    await user.click(screen.getByRole('button', { name: 'Devolver Pix' }))
    await autorizar(user)
    expect(await screen.findByText('Pix devolvido', { selector: 'h2' })).toBeInTheDocument()
    expect(valorDisponivelDevolucao(atlas.id, 'm2')).toBe(0)
  })
})
