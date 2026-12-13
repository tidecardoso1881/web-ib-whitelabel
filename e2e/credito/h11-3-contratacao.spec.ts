import type { Page } from '@playwright/test'
import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
  type ContaDemo,
} from '../support/fixtures'

async function abrirContratacao(page: Page, produto: string, valor: string, conta?: ContaDemo) {
  await entrarDireto(page, `/banco/credito/simulacao/${produto}`, conta)
  await page.getByRole('textbox', { name: 'Valor do crédito' }).fill(valor)
  await page.getByRole('button', { name: 'Contratar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Contratação de crédito' })).toBeVisible()
}

async function confirmarSenha(page: Page, titulo = 'Confirmar contratação de crédito') {
  const senha = page.getByRole('dialog', { name: titulo })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  await tecla.focus()
  for (let i = 0; i < 6; i++) await page.keyboard.press('Enter')
  await senha.getByRole('button', { name: 'Confirmar', exact: true }).click()
}

async function contratar(page: Page) {
  await page.getByRole('checkbox', { name: 'Li e aceito' }).check()
  await page.getByRole('button', { name: 'Confirmar contratação', exact: true }).click()
  await confirmarSenha(page)
}

async function aprovarCapitalDeGiro(page: Page) {
  await page.getByRole('link', { name: 'Ver aprovações' }).click()
  await page.getByRole('button', { name: 'Detalhes de Contratação de Capital de giro' }).click()
  await page
    .getByRole('dialog', { name: 'Detalhes da pendência' })
    .getByRole('button', { name: 'Aprovar', exact: true })
    .click()
  await digitarToken(page, '123456')
  await expect(page.getByRole('status').filter({ hasText: 'Pendência aprovada' })).toBeVisible()
}

const saldoEmReais = /^R\$\s?[\d.,]+$/
const formatoSaldo = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const lerSaldo = (texto: string) => Number(texto.replace(/[^\d,]/g, '').replace(',', '.'))

test.describe('H11.3 Contratação de crédito', () => {
  test('H11.3-a apresenta o resumo, exige o termo e permite cancelar ou confirmar com senha', async ({
    page,
  }) => {
    await abrirContratacao(page, 'capital-de-giro', '2500')
    const resumo = page.getByRole('region', { name: 'Resumo da contratação' })
    await expect(resumo.getByText('Capital de giro')).toBeVisible()
    await expect(resumo.getByText(/R\$\s*2\.500,00/)).toBeVisible()
    const termo = page.getByRole('region', { name: 'Condições de contratação' })
    expect(await termo.evaluate((elemento) => elemento.scrollHeight)).toBeGreaterThan(
      await termo.evaluate((elemento) => elemento.clientHeight),
    )
    const confirmar = page.getByRole('button', { name: 'Confirmar contratação', exact: true })
    await expect(confirmar).toBeDisabled()
    await page.getByRole('checkbox', { name: 'Li e aceito' }).check()
    await confirmar.click()
    const senha = page.getByRole('dialog', { name: 'Confirmar contratação de crédito' })
    await expect(senha.getByRole('button', { name: 'Confirmar', exact: true })).toBeDisabled()
    await senha.getByRole('button', { name: 'Cancelar', exact: true }).click()
    await expect(senha).toHaveCount(0)
    await expect(confirmar).toBeEnabled()
    await semRolagemLateral(page)
    // O avatar da Topbar tem um achado conhecido no teste de regressão E03.
    const avatar = await page
      .getByRole('button', { name: 'Menu de Marina Duarte' })
      .getAttribute('id')
    const violacoes = await violacoesDeAcessibilidade(page)
    expect(
      violacoes.filter(
        (v) => !(v.startsWith('label-content-name-mismatch:') && v.endsWith(` -> #${avatar}`)),
      ),
    ).toEqual([])
    await confirmar.click()
    await confirmarSenha(page)
    await expect(
      page.getByRole('status').filter({ hasText: 'Aguardando assinaturas' }),
    ).toBeVisible()
  })

  test('H11.3-b libera na conta com um assinante, gera comprovante PDF e publica no razão', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await abrirContratacao(page, 'hot-money', '2500', 'atelie-verde')
    await contratar(page)
    await expect(page.getByRole('status').filter({ hasText: 'Crédito liberado' })).toBeVisible()
    const comprovante = page.getByRole('region', { name: 'Comprovante de contratação' })
    await expect(comprovante.getByText('Hot money')).toBeVisible()
    await expect(comprovante.getByText(/R\$\s*2\.490,50/)).toBeVisible()
    const download = page.waitForEvent('download')
    await comprovante.getByRole('button', { name: 'Baixar PDF' }).click()
    expect((await download).suggestedFilename()).toMatch(/^comprovante-contratacao-.*\.pdf$/)

    await page.goto('/banco/extrato')
    const movimentos = page.getByRole('region', { name: 'Movimentações' })
    const entrada = movimentos.getByRole('row', { name: /Liberação de crédito.*Hot money/ })
    await expect(entrada.getByRole('cell', { name: 'Crédito', exact: true })).toBeVisible()
    await expect(entrada.getByRole('cell', { name: /R\$\s*2\.490,50/ })).toBeVisible()
    await expect(movimentos.getByRole('row', { name: /Parcela de crédito 1\/1/ })).toBeVisible()

    await page.goto('/banco')
    await expect(page.getByText(/R\$\s*20\.695,10/).first()).toBeVisible()
  })

  test('H11.3-c envia o pedido acima da alçada para Aprovações e reserva o limite', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/credito')
    const limite = page.getByRole('region', { name: 'Resumo de crédito' }).locator('dd').first()
    await expect(limite).toHaveText(/R\$\s*[\d.]+,\d{2}/)
    const limiteAntes = Number((await limite.innerText()).replace(/\D/g, ''))
    await page.goto('/banco/credito/simulacao/capital-de-giro')
    await page.getByRole('textbox', { name: 'Valor do crédito' }).fill('60000')
    await page.getByRole('button', { name: 'Contratar', exact: true }).click()
    await contratar(page)
    await expect(
      page.getByRole('status').filter({ hasText: 'Enviado para aprovação' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ver aprovações' })).toHaveAttribute(
      'href',
      '/banco/aprovacoes',
    )
    const aprovacaoSalva = await page.evaluate(
      () => localStorage.getItem('ib:aprovacoes:atlas') ?? '',
    )
    expect(JSON.parse(aprovacaoSalva)).toMatchObject({
      data: expect.arrayContaining([
        expect.objectContaining({
          tipo: 'Crédito',
          status: 'pendente',
          valor: 60_000,
          descricao: 'Contratação de Capital de giro',
        }),
      ]),
    })
    await page.goto('/banco/credito')
    await expect(limite).toHaveText(/R\$\s*[\d.]+,\d{2}/)
    expect(Number((await limite.innerText()).replace(/\D/g, ''))).toBe(limiteAntes - 6_000_000)
  })

  test('P10d-a/b mantém saldo e extrato até a última assinatura do contrato aprovado', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await abrirContratacao(page, 'capital-de-giro', '60000')
    const saldo = page.getByRole('banner').getByText(saldoEmReais)
    await expect(saldo).toBeVisible()
    const saldoAntes = await saldo.innerText()
    await contratar(page)
    await aprovarCapitalDeGiro(page)
    await expect(saldo).toHaveText(saldoAntes)

    await page.goto('/banco/extrato')
    const movimentos = page.getByRole('region', { name: 'Movimentações' })
    const entrada = movimentos.getByRole('row', { name: /Liberação de crédito.*Capital de giro/ })
    await expect(
      movimentos.getByRole('table', { name: /^Movimentações de / }).first(),
    ).toBeVisible()
    await expect(entrada).toHaveCount(0)

    await page.goto('/banco/credito/contratos')
    const contrato = page
      .getByRole('table', { name: 'Contratos ativos' })
      .getByRole('row', { name: /Capital de giro/ })
      .filter({ hasText: /R\$\s*60\.000,00/ })
    await expect(contrato.getByText('Aguardando assinaturas', { exact: true })).toBeVisible()
    await contrato.getByRole('link', { name: 'Ver contrato de Capital de giro' }).click()
    await page.getByRole('link', { name: 'Ver assinaturas' }).click()
    const ordem = page.getByRole('region', { name: 'Ordem de assinatura' })
    await ordem.getByRole('button', { name: 'Assinar', exact: true }).click()
    await confirmarSenha(page, 'Confirmar assinatura de crédito')
    const simular = ordem.getByRole('button', { name: 'Simular assinatura' })
    await expect(simular).toBeEnabled()
    await expect(saldo).toHaveText(saldoAntes)
    await simular.click()
    await expect(page.getByRole('status').filter({ hasText: 'Crédito liberado' })).toBeVisible()
    await expect(saldo).toHaveText(formatoSaldo.format(lerSaldo(saldoAntes) + 59_772))

    await page.goto('/banco/extrato')
    await expect(entrada).toHaveCount(1)
    await expect(entrada.getByRole('cell', { name: /R\$\s*59\.772,00/ })).toBeVisible()
  })

  test('P10d-c libera na aprovação quando o contrato tem um único representante', async ({
    page,
  }) => {
    await abrirContratacao(page, 'capital-de-giro', '52000', 'atelie-verde')
    const saldo = page.getByRole('banner').getByText(saldoEmReais)
    await expect(saldo).toBeVisible()
    const saldoAntes = await saldo.innerText()
    await contratar(page)
    await aprovarCapitalDeGiro(page)
    await expect(saldo).toHaveText(formatoSaldo.format(lerSaldo(saldoAntes) + 51_802.4))

    await page.getByRole('link', { name: 'Ver comprovante', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
    await expect(
      page.getByText('Liberação de crédito · Capital de giro', { exact: true }),
    ).toBeVisible()
  })

  test('H11.3-d exige recebíveis suficientes e exibe o valor líquido da antecipação', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await abrirContratacao(page, 'antecipacao', '20000', 'atelie-verde')
    const recebiveis = page.getByRole('group', { name: 'Recebíveis para antecipar' })
    const confirmar = page.getByRole('button', { name: 'Confirmar contratação', exact: true })
    await page.getByRole('checkbox', { name: 'Li e aceito' }).check()
    await recebiveis.getByRole('checkbox', { name: /Boleto.*Empório Vila Primavera/ }).check()
    await expect(confirmar).toBeDisabled()
    await recebiveis.getByRole('checkbox', { name: /Cartão.*Casa Jacutinga/ }).check()
    await expect(recebiveis.getByText('Valor líquido')).toBeVisible()
    await expect(recebiveis.getByText(/R\$\s*19\.924,00/)).toBeVisible()
    await expect(confirmar).toBeEnabled()
    await page.evaluate(() => localStorage.setItem('ib:servicos-falha', 'lancamentos'))
    await confirmar.click()
    await confirmarSenha(page)
    await expect(
      page.getByRole('alert').filter({ hasText: 'A contratação não foi confirmada' }),
    ).toBeVisible()
    await page.evaluate(() => localStorage.removeItem('ib:servicos-falha'))
    await page.getByRole('button', { name: 'Tentar confirmar de novo' }).click()
    await confirmarSenha(page)
    const comprovante = page.getByRole('region', { name: 'Comprovante de contratação' })
    await expect(comprovante.getByText(/R\$\s*19\.924,00/)).toBeVisible()
  })
})
