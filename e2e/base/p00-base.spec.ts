import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'
import { build } from 'vite'
import type { Operacoes } from './p00-operacoes'
import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

declare global {
  interface Window {
    p00: Operacoes
  }
}

const conta = 'atlas'
let codigo: string

test.describe.configure({ mode: 'default' })

async function carregarOperacoes(page: Page) {
  if (!codigo) {
    const resultado = await build({
      configFile: false,
      define: { 'process.env.NODE_ENV': '"production"' },
      resolve: { alias: { '@': fileURLToPath(new URL('../../apps/ib/src', import.meta.url)) } },
      logLevel: 'error',
      build: {
        write: false,
        lib: {
          entry: fileURLToPath(new URL('./p00-operacoes.ts', import.meta.url)),
          name: 'p00',
          formats: ['iife'],
        },
      },
    })
    if (!Array.isArray(resultado)) throw new Error('Bundle de operações dos testes indisponível.')
    const chunk = resultado[0]?.output.find((item) => item.type === 'chunk')
    if (!chunk) throw new Error('Bundle de operações dos testes vazio.')
    codigo = chunk.code
  }
  await page.addScriptTag({ content: codigo })
  await expect.poll(() => page.evaluate(() => typeof window.p00)).toBe('object')
}

async function tocarMenu(page: Page, item: string) {
  await page
    .getByRole('navigation', { name: 'Menu principal' })
    .getByRole('button', { name: item, exact: true })
    .click()
}

async function mostrarUltimasTransacoes(page: Page) {
  await page.getByRole('button', { name: 'Organizar tela' }).click()
  await page
    .getByRole('radiogroup', { name: 'Tamanho do card Extrato' })
    .getByRole('radio', { name: 'Médio' })
    .click()
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
}

function saidasDaHome(page: Page) {
  const extrato = page.getByRole('region', { name: 'Extrato', exact: true })
  return extrato.locator('dl').filter({ visible: true }).locator('dd').nth(1)
}

function centavos(texto: string | null) {
  return Number(texto?.replace(/\D/g, ''))
}

async function pagarMilReais(page: Page) {
  await page.goto('/banco/pix/pagar')
  await page
    .getByRole('textbox', { name: 'Chave Pix', exact: true })
    .fill('financeiro@exemplo.com.br')
  await page.getByRole('textbox', { name: 'Valor', exact: true }).fill('100000')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar Pix' }).click()
  const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await senha.getByRole('button', { name: 'Confirmar' }).click()
  await digitarToken(page, '123456')
  const comprovante = page.getByRole('region', { name: 'Pix enviado' })
  await expect(comprovante.getByText(/R\$\s?1\.000,00/)).toBeVisible()
}

test('P00c-a a Home mostra o Skeleton e depois o saldo e os movimentos', async ({ page }) => {
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 5_000))
  await entrarDireto(page)
  await expect(page.getByText('Carregando a Home…')).toBeAttached()
  await page.clock.resume()
  await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()
  await mostrarUltimasTransacoes(page)
  await expect(
    page
      .getByRole('region', { name: 'Extrato', exact: true })
      .getByRole('link', { name: /TED enviada/ })
      .first(),
  ).toBeVisible()
})

test('P00c-b a Home permite tentar de novo depois de uma falha no razão', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ib:servicos-falha', 'lancamentos'))
  await entrarDireto(page)
  const alerta = page.getByRole('alert').filter({ hasText: 'Não foi possível carregar os dados' })
  await expect(alerta).toBeVisible()
  await page.evaluate(() => localStorage.removeItem('ib:servicos-falha'))
  await alerta.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(alerta).toHaveCount(0)
  await expect(saidasDaHome(page)).toBeVisible()
})

test('P00c-c a Home atualiza o saldo após um lançamento do serviço em outra aba', async ({
  page,
}) => {
  await entrarDireto(page)
  await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()
  const outraAba = await page.context().newPage()
  await entrarDireto(outraAba)
  await carregarOperacoes(outraAba)
  await outraAba.evaluate(
    (conta) =>
      window.p00.servicos.lancamentos.registrar({
        conta,
        lancamento: {
          data: new Date().toISOString(),
          canal: 'TED',
          tipo: 'TED de teste de serviço',
          contraparte: 'Oficina Horizonte Dourado',
          valor: -500,
          status: 'efetivado',
        },
      }),
    conta,
  )
  await expect(page.getByRole('banner').getByText('R$ 248.430,15')).toBeVisible()
  await outraAba.close()
})

test('P00c-g as saídas da Home aumentam pelo valor do Pix pago', async ({ page }) => {
  await entrarDireto(page)
  const saidas = saidasDaHome(page)
  await expect(saidas).toBeVisible()
  const antes = centavos(await saidas.textContent())
  await pagarMilReais(page)
  await page.goto('/banco')
  await expect.poll(async () => centavos(await saidas.textContent())).toBe(antes + 100_000)
})

test('P00c-h Pagar com Pix exibe o mesmo limite disponível que o serviço', async ({ page }) => {
  await entrarDireto(page)
  await pagarMilReais(page)
  await page.goto('/banco/pix/pagar')
  await carregarOperacoes(page)
  const limite = await page.evaluate(async (conta) => {
    const atual = await window.p00.servicos.limites.listar({ conta })
    return atual.tipos.Pix.pj.disponivel
  }, conta)
  expect(limite).toBe(27_171)
  const linhaPJ = page
    .getByRole('region', { name: 'Limites disponíveis' })
    .locator('dl > div')
    .filter({ hasText: 'Pessoa jurídica' })
  await expect(linhaPJ.getByText('R$ 27.171,00')).toBeVisible()
})

test('P00-a menu abre as onze áreas com a trilha e a rota da área', async ({ page }) => {
  await entrarDireto(page)
  const areas = [
    ['Pix', 'pix'],
    ['Transferências e pagamentos', 'transferencias'],
    ['Cobrança', 'cobranca'],
    ['Extrato', 'extrato'],
    ['Aprovações', 'aprovacoes'],
    ['Cartões', 'cartoes'],
    ['Limites', 'limites'],
    ['Multicontas', 'multicontas'],
    ['Tarifas', 'tarifas'],
    ['Crédito', 'credito'],
    ['Ajuda', 'ajuda'],
  ]
  for (const [titulo, rota] of areas) {
    await tocarMenu(page, titulo)
    await expect(page).toHaveURL(new RegExp(`/banco/${rota}$`))
    await expect(page.getByRole('heading', { name: titulo, level: 1 })).toBeVisible()
    const trilha = page.getByRole('navigation', { name: 'Você está em' })
    await expect(trilha.getByRole('link', { name: 'Início' })).toHaveAttribute('href', '/banco')
    await expect(trilha.locator('[aria-current=page]')).toHaveText(titulo)
    if (rota === 'extrato') {
      await expect(page.getByRole('button', { name: /^Últimos 30 dias/ })).toBeVisible()
      await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()
    } else if (rota === 'credito') {
      await expect(page.getByRole('region', { name: 'Resumo de crédito' })).toBeVisible()
    } else if (rota === 'cartoes') {
      // Cartões (P09) já tem tela de verdade: a lista de todos os cartões.
      await expect(page.getByRole('region', { name: 'Todos os cartões' })).toBeVisible()
    } else if (rota === 'transferencias') {
      await expect(page.getByRole('region', { name: 'Resumo da semana' })).toBeVisible()
    } else if (rota === 'limites' || rota === 'tarifas' || rota === 'ajuda') {
      // Limites, Tarifas e Ajuda (P11) já têm tela de verdade: o título e a trilha bastam aqui.
      await expect(page.getByText('Em construção nesta rodada')).toHaveCount(0)
    } else if (rota === 'aprovacoes') {
      // Aprovações (P06) já tem tela de verdade: o título e a trilha bastam aqui.
      await expect(page.getByText('Em construção nesta rodada')).toHaveCount(0)
    } else if (rota === 'multicontas') {
      // Multicontas (P12) já tem tela de verdade: o resumo das contas.
      await expect(page.getByRole('region', { name: 'Resumo das contas' })).toBeVisible()
    } else if (rota !== 'pix') {
      await expect(page.getByText('Em construção nesta rodada')).toBeVisible()
    }
  }
  await tocarMenu(page, 'Início')
  await expect(page).toHaveURL(/\/banco$/)
})

test('P00-b lançamento efetivado atualiza o saldo e abre o comprovante na Home', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-12T18:00:00Z'))
  await entrarDireto(page)
  await carregarOperacoes(page)
  const saldo = page.getByRole('banner')
  await expect(saldo.getByText('R$ 248.930,15')).toBeVisible()
  const lancamento = await page.evaluate(
    (id) =>
      window.p00.registrarLancamento(id, {
        data: new Date().toISOString(),
        canal: 'TED',
        tipo: 'TED de teste P00',
        contraparte: 'Oficina Rosário de Luz',
        valor: -123.45,
        status: 'efetivado',
      }),
    conta,
  )
  await page.reload()
  await expect(saldo.getByText('R$ 248.806,70')).toBeVisible()
  await mostrarUltimasTransacoes(page)
  const movimento = page
    .getByRole('region', { name: 'Extrato' })
    .getByRole('link', { name: /^TED de teste P00/ })
  await expect(movimento).toBeVisible()
  await movimento.click()
  await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`/banco/comprovante/${lancamento.id}$`))
  await expect(
    page.getByRole('navigation', { name: 'Você está em' }).getByRole('link', { name: 'Extrato' }),
  ).toHaveAttribute('href', '/banco/extrato')
  await expect(page.getByText('Oficina Rosário de Luz')).toBeVisible()
})

test('P00-c aprovar reduz a fila e registra uma saída uma única vez', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-12T18:00:00Z'))
  await entrarDireto(page)
  await carregarOperacoes(page)
  const id = await page.evaluate(
    (id) =>
      window.p00.enfileirar(id, {
        tipo: 'TED',
        descricao: 'Operação para aprovar',
        valor: 50,
        lancamento: {
          data: new Date().toISOString(),
          canal: 'TED',
          tipo: 'TED aprovada P00',
          contraparte: 'Estúdio Passo das Nuvens',
          valor: -50,
        },
      }).id,
    conta,
  )
  await page.reload()
  const fila = page.getByRole('region', { name: 'Aprovações' })
  const pagamentos = fila.getByRole('listitem').filter({ hasText: 'Transferências e pagamentos' })
  await expect(pagamentos).toContainText('6 pendentes')
  await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()

  await tocarMenu(page, 'Pix')
  await expect(page.getByRole('button', { name: 'Aprovações, 9 pendentes' })).toBeVisible()
  const outraAba = await page.context().newPage()
  await entrarDireto(outraAba)
  await carregarOperacoes(outraAba)
  await outraAba.evaluate(
    ({ conta, id }) => {
      window.p00.aprovar(conta, [id, id])
      window.p00.aprovar(conta, [id])
    },
    { conta, id },
  )
  await tocarMenu(page, 'Início')
  await expect(pagamentos).toContainText('5 pendentes')
  await expect(page.getByRole('banner').getByText('R$ 248.880,15')).toBeVisible()
  await mostrarUltimasTransacoes(page)
  await expect(page.getByRole('link', { name: /^TED aprovada P00/ })).toHaveCount(1)
  await tocarMenu(page, 'Pix')
  await expect(page.getByRole('button', { name: 'Aprovações, 8 pendentes' })).toBeVisible()
  await outraAba.close()
})

test('P00-d agendamento ativo aparece no razão como futuro e sai ao cancelar', async ({ page }) => {
  await entrarDireto(page, '/banco/pix')
  await carregarOperacoes(page)
  const resultado = await page.evaluate((id) => {
    const data = '2030-03-15'
    const saldo = window.p00.saldoAtual(id)
    const agendamento = window.p00.agendarPix(id, {
      contatoNome: 'Casa do Cedro Claro',
      chave: null,
      valor: 459,
      data,
      recorrencia: 'mensal',
    })
    const item = window.p00.lerLancamentos(id).find((l) => l.id === agendamento.id)
    const saldoDepois = window.p00.saldoAtual(id)
    window.p00.cancelarAgendamento(id, agendamento.id)
    const cancelado = window.p00.lerLancamentos(id).find((l) => l.id === agendamento.id)
    return { item, cancelado, saldo, saldoDepois }
  }, conta)
  expect(resultado.item).toMatchObject({
    canal: 'Pix',
    status: 'futuro',
    data: '2030-03-15',
    contraparte: 'Casa do Cedro Claro',
    valor: -459,
  })
  expect(resultado.cancelado).toBeUndefined()
  expect(resultado.saldoDepois).toBe(resultado.saldo)
  await page.getByRole('button', { name: 'Extrato Pix', exact: true }).click()
  await expect(page).toHaveURL(/\/banco\/pix\/extrato$/)
  await expect(page.getByRole('navigation', { name: 'Você está em' })).toHaveText(
    /Início\s*Pix\s*Extrato Pix/,
  )
})

test('P00-e o menu do avatar abre as telas da conta (menu novo do P13; Notificações pelo sino)', async ({
  page,
}) => {
  await entrarDireto(page)
  const destinos = [
    ['Meu perfil', 'perfil'],
    ['Dados cadastrais', 'dados'],
    ['Segurança', 'seguranca'],
    ['Gestão de acessos', 'acessos'],
  ]
  for (const [titulo, rota] of destinos) {
    await page.getByRole('button', { name: /^Menu de / }).click()
    await page.getByRole('menuitem', { name: titulo, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/banco/conta/${rota}$`))
    await expect(page.getByRole('heading', { name: titulo, level: 1 })).toBeVisible()
  }
})

test('P00-f as novas telas mantêm o tema, o layout e os fluxos existentes', async ({
  page,
  tema,
}) => {
  await entrarDireto(page, '/banco/pix')
  await page.getByRole('button', { name: 'Pix automático', exact: true }).click()
  await expect(page.getByText('Em breve nesta demonstração')).toBeVisible()
  await tocarMenu(page, 'Extrato')
  await expect(page.locator('html')).toHaveAttribute('data-theme', tema)
  await semRolagemLateral(page)
  // O rótulo visível do avatar já foi reportado na regressão do E3.
  expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
})

test('P00 devolução Pix respeita o valor restante e mantém o histórico do recebimento', async ({
  page,
}) => {
  await entrarDireto(page, '/banco/pix')
  await carregarOperacoes(page)
  const r = await page.evaluate((id) => {
    const disponivel = window.p00.valorDisponivelDevolucao(id, 't1')
    const parcial = window.p00.registrarDevolucao(id, 't1', 25, 'Valor errado')
    const saldoRestante = window.p00.valorDisponivelDevolucao(id, 't1')
    const excedente = window.p00.registrarDevolucao(id, 't1', saldoRestante + 0.01, 'Valor errado')
    const total = window.p00.registrarDevolucao(id, 't1', saldoRestante, 'Valor errado')
    return {
      disponivel,
      parcial,
      saldoRestante,
      excedente,
      total,
      final: window.p00.valorDisponivelDevolucao(id, 't1'),
      saldo: window.p00.saldoAtual(id),
      recebimento: window.p00.lerLancamentos(id).find((l) => l.id === 't1'),
    }
  }, conta)
  expect(r.disponivel).toBe(1250)
  expect(r.parcial).toMatchObject({
    direcao: 'enviado',
    tipo: 'devolucao',
    devolucaoDe: 't1',
    valor: 25,
  })
  expect(r.saldoRestante).toBe(1225)
  expect(r.excedente).toBeNull()
  expect(r.total).toMatchObject({ valor: 1225 })
  expect(r.final).toBe(0)
  expect(r.saldo).toBe(247_680.15)
  expect(r.recebimento).toMatchObject({ status: 'efetivado', valor: 1250 })
})
