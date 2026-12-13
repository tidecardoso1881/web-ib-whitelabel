import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const GESTAO = '/banco/cobranca/gestao'
const PAINEL = '/banco/cobranca'
const moeda = /^R\$\s*[\d.]+,\d{2}$/u
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const centavos = (texto: string) => Number(texto.replace(/\D/gu, ''))

const tabela = (page: Page) => page.getByRole('table', { name: 'Boletos da conta' })
const detalhe = (page: Page) => page.getByRole('dialog', { name: 'Detalhes do boleto' })

async function selecionarDois(page: Page) {
  const linhas = tabela(page).getByRole('row')
  await linhas.nth(1).getByRole('checkbox').check()
  await linhas.nth(2).getByRole('checkbox').check()
  await expect(page.getByText('2 selecionados', { exact: true })).toBeVisible()
}

async function abrirConfirmacao(page: Page, acao: string) {
  await page.getByRole('button', { name: acao, exact: true }).click()
  const confirmacao = page.getByRole('alertdialog', { name: `${acao}?` })
  await expect(confirmacao).toBeVisible()
  return confirmacao
}

test.describe('H8.3 Gestão de boletos', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'))
    await entrarDireto(page, GESTAO)
  })

  test('H8.3-a mostra as abas com contagens, busca, filtro de vencimento e ordenação', async ({
    page,
  }) => {
    await expect(page.getByRole('heading', { name: 'Gestão de boletos' })).toBeVisible()
    const abas = page.getByRole('tablist', { name: 'Situação dos boletos' })
    for (const nome of [
      'Todos',
      'A vencer',
      'Vencidos',
      'Pagos',
      'Protestados',
      'Negativados',
      'Negociados',
      'Recorrências',
    ]) {
      await expect(abas.getByRole('tab', { name: new RegExp(`^${nome} \\d+$`, 'u') })).toBeVisible()
    }
    for (const nome of ['Nosso número', 'Pagador', 'Vencimento', 'Valor', 'Status', 'Ações']) {
      await expect(
        tabela(page).getByRole('columnheader', { name: nome, exact: true }),
      ).toBeVisible()
    }
    await abas.getByRole('tab', { name: /^Protestados \d+$/u }).click()
    await expect(tabela(page).getByRole('cell', { name: 'Protestado', exact: true })).toHaveCount(3)
    await abas.getByRole('tab', { name: /^Todos \d+$/u }).click()

    const valor = tabela(page).getByRole('columnheader', { name: 'Valor', exact: true })
    await valor.getByRole('button', { name: 'Valor' }).click()
    await expect(valor).toHaveAttribute('aria-sort', /^(ascending|descending)$/u)
    const valores = tabela(page).getByRole('cell', { name: /^R\$/u })
    const numeros = (await valores.allTextContents()).map((texto) =>
      Number(texto.replace(/[^\d]/gu, '')),
    )
    const crescente = (await valor.getAttribute('aria-sort')) === 'ascending'
    expect(numeros).toEqual([...numeros].sort((a, b) => (crescente ? a - b : b - a)))

    const busca = page.getByRole('searchbox', { name: 'Buscar boletos' })
    await busca.fill('lago de cedro')
    await expect(
      tabela(page).getByRole('cell', { name: 'Armazém Lago de Cedro', exact: true }),
    ).toHaveCount(3)
    await page.getByRole('button', { name: 'Limpar busca' }).click()

    await page.getByRole('button', { name: 'Filtrar', exact: true }).click()
    const filtros = page.getByRole('dialog', { name: 'Filtros' })
    await filtros.getByRole('textbox', { name: 'Início' }).fill('15/12/2026')
    await filtros.getByRole('textbox', { name: 'Fim' }).fill('15/12/2026')
    await filtros.getByRole('button', { name: 'Filtrar', exact: true }).click()
    await expect(tabela(page).getByRole('cell', { name: '15/12/2026' })).toHaveCount(3)
    await expect(tabela(page).getByRole('row')).toHaveCount(4)
    await semRolagemLateral(page)

    // O rótulo visível do avatar já foi reportado na regressão do portal.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H8.3-b confirma envio, prorrogação, exportação e cancelamento em lote', async ({
    page,
  }) => {
    await page.getByRole('tab', { name: /^A vencer \d+$/u }).click()

    await selecionarDois(page)
    const envio = await abrirConfirmacao(page, 'Enviar 2ª via por e-mail')
    await envio.getByRole('button', { name: 'Sim, enviar' }).click()
    await expect(page.getByText('2 boletos enviados por e-mail (simulação)')).toBeVisible()

    await selecionarDois(page)
    const prorrogar = await abrirConfirmacao(page, 'Prorrogar vencimento')
    await prorrogar.getByRole('textbox', { name: 'Novo vencimento' }).fill('12/03/2027')
    await prorrogar.getByRole('button', { name: 'Sim, prorrogar' }).click()
    await expect(
      page.getByRole('status').filter({ hasText: '2 boletos prorrogados' }),
    ).toBeVisible()
    await expect(tabela(page).getByRole('cell', { name: '12/03/2027' })).toHaveCount(2)

    await selecionarDois(page)
    const exportar = await abrirConfirmacao(page, 'Exportar CSV')
    const baixar = page.waitForEvent('download')
    await exportar.getByRole('button', { name: 'Sim, exportar' }).click()
    const csv = await baixar
    expect(csv.suggestedFilename()).toBe('boletos.csv')
    const caminho = await csv.path()
    expect(await readFile(caminho, 'utf8')).toContain('12/03/2027')
    await expect(page.getByRole('status').filter({ hasText: '2 boletos exportados' })).toBeVisible()

    await selecionarDois(page)
    const cancelar = await abrirConfirmacao(page, 'Baixar/cancelar')
    await cancelar.getByRole('button', { name: 'Sim, cancelar' }).click()
    await expect(page.getByRole('status').filter({ hasText: '2 boletos cancelados' })).toBeVisible()
    await expect(tabela(page).getByRole('cell', { name: '12/03/2027' })).toHaveCount(0)
  })

  test('H8.3-c abre o detalhe com o histórico e envia uma segunda via individual', async ({
    page,
  }) => {
    await page.getByRole('tab', { name: /^Pagos \d+$/u }).click()
    const abrir = tabela(page)
      .getByRole('button', { name: /^Abrir detalhes do boleto /u })
      .first()
    await abrir.click()
    await expect(page).toHaveURL(/\/banco\/cobranca\/gestao\/[^/]+$/u)
    const historico = detalhe(page).getByRole('region', { name: 'Histórico do boleto' })
    for (const evento of ['Emitido', 'Enviado', 'Visualizado', 'Pago']) {
      await expect(historico.getByText(evento, { exact: true })).toBeVisible()
    }
    await expect(detalhe(page).getByRole('button', { name: 'Simular pagamento' })).toHaveCount(0)

    const envio = await abrirConfirmacao(page, 'Enviar 2ª via por e-mail')
    await envio.getByRole('button', { name: 'Sim, enviar' }).click()
    await expect(detalhe(page).getByText('1 boleto enviado por e-mail (simulação)')).toBeVisible()
    await expect(historico.getByText('Enviado', { exact: true })).toHaveCount(2)

    await page.keyboard.press('Escape')
    await expect(detalhe(page)).toHaveCount(0)
    await expect(abrir).toBeFocused()
  })

  test('H8.3-d simula o recebimento e atualiza o boleto, o painel, o Extrato e a Home', async ({
    page,
  }) => {
    await page.goto('/banco')
    const saldoHome = page.getByRole('banner').getByText(moeda)
    const entradasHome = page
      .getByRole('region', { name: 'Extrato', exact: true })
      .getByRole('definition')
      .first()
    await expect(saldoHome).toBeVisible()
    await expect(entradasHome).toHaveText(moeda)
    const saldoAntes = centavos(await saldoHome.innerText())
    const entradasAntes = centavos(await entradasHome.innerText())

    await page.goto(PAINEL)
    const quantidadePaga = page
      .getByRole('region', { name: 'Resumo da carteira' })
      .getByText('Pagos', { exact: true })
      .locator('..')
      .getByText(/^\d+ boletos?$/u)
    await expect(quantidadePaga).toBeVisible()
    const pagosAntes = Number.parseInt(await quantidadePaga.innerText(), 10)

    await page.goto(GESTAO)
    await page.getByRole('tab', { name: /^A vencer \d+$/u }).click()
    const linha = tabela(page).getByRole('row').nth(1)
    const pagador = await linha.getByRole('cell').nth(2).textContent()
    if (!pagador) throw new Error('O boleto escolhido está sem pagador')
    await linha.getByRole('button', { name: /^Abrir detalhes do boleto /u }).click()
    await expect(detalhe(page).getByText('Simulação', { exact: true })).toBeVisible()

    const simular = await abrirConfirmacao(page, 'Simular pagamento')
    await simular.getByRole('button', { name: 'Sim, simular' }).click()
    await expect(detalhe(page).getByText('1 boleto liquidado na simulação')).toBeVisible()
    await expect(detalhe(page).getByText('Pago', { exact: true })).toBeVisible()
    await expect(detalhe(page).getByText('Pago (simulação)', { exact: true })).toBeVisible()
    await expect(detalhe(page).getByRole('button', { name: 'Simular pagamento' })).toHaveCount(0)

    await page.goto(PAINEL)
    await expect(page.getByRole('heading', { name: 'Cobrança' })).toBeVisible()
    await expect(quantidadePaga).toHaveText(`${pagosAntes + 1} boletos`)

    await page.goto('/banco/extrato')
    const recebimento = page
      .getByRole('table', { name: 'Movimentações de 14/12/2026' })
      .getByRole('row', { name: /Recebimento de boleto/u })
    await expect(recebimento).toContainText(pagador)
    await expect(recebimento).toContainText('Cobrança')
    const credito = recebimento.getByRole('cell', { name: /\+\s*R\$/u })
    await expect(credito).toBeVisible()
    const valorPago = centavos(await credito.innerText())
    expect(valorPago).toBeGreaterThan(0)

    await page.goto('/banco')
    await expect(saldoHome).toHaveText(reais.format((saldoAntes + valorPago) / 100))
    await expect(entradasHome).toHaveText(reais.format((entradasAntes + valorPago) / 100))
  })
})
