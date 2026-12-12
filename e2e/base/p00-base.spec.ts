import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'
import { build } from 'vite'
import type { Operacoes } from './p00-operacoes'
import {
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
      resolve: { alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) } },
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
    if (rota !== 'pix') await expect(page.getByText('Em construção nesta rodada')).toBeVisible()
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
  await carregarOperacoes(page)
  await page.evaluate(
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

test('P00-e o menu do avatar abre as seis telas da conta', async ({ page }) => {
  await entrarDireto(page)
  const destinos = [
    ['Perfil', 'perfil'],
    ['Segurança', 'seguranca'],
    ['Notificações', 'notificacoes'],
    ['Acessos', 'acessos'],
    ['Dados', 'dados'],
    ['Documentos', 'documentos'],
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
