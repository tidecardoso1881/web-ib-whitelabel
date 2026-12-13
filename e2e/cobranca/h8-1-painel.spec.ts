import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const painel = '/banco/cobranca'
const totais = ['A vencer', 'Vencidos', 'Pagos'] as const

test.describe('H8.1 Painel de cobrança', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-10T15:00:00Z'))
    await entrarDireto(page, painel)
    await expect(page.getByRole('heading', { name: 'Cobrança', exact: true })).toBeVisible()
  })

  test('H8.1-a mostra seis atalhos e os totais com quantidade e valor', async ({ page }) => {
    const atalhos = page.getByRole('list', { name: 'Atalhos de cobrança' })
    for (const nome of [
      'Emitir boleto',
      'Gestão de boletos',
      'Emissão por planilha',
      'Pagadores',
      'Link de pagamento',
      'DDA',
    ]) {
      await expect(atalhos.getByRole('button', { name: nome, exact: true })).toBeVisible()
    }
    const carteira = page.getByRole('region', { name: 'Resumo da carteira' })
    for (const rotulo of totais) {
      const cartao = carteira.getByText(rotulo, { exact: true }).locator('..')
      await expect(cartao).toContainText(/R\$\s*[\d.]+,\d{2}/)
      await expect(cartao).toContainText(/\d+ boletos?/)
    }
    await semRolagemLateral(page)
    // O avatar da Topbar tem um achado conhecido na regressão E03.
    const avatar = await page
      .getByRole('button', { name: 'Menu de Marina Duarte' })
      .getAttribute('id')
    const violacoes = await violacoesDeAcessibilidade(page)
    expect(
      violacoes.filter(
        (falha) =>
          !(falha.startsWith('label-content-name-mismatch:') && falha.endsWith(` -> #${avatar}`)),
      ),
    ).toEqual([])
  })

  test('H8.1-b filtra os totais e os recebimentos por dia por período e cedente', async ({
    page,
  }) => {
    const carteira = page.getByRole('region', { name: 'Resumo da carteira' })
    const periodo = carteira.getByRole('combobox', { name: 'Período' })
    const cedente = carteira.getByRole('combobox', { name: 'Cedente' })
    const grafico = carteira.getByRole('img', { name: 'Gráfico de recebimentos por dia' })
    const valores = carteira.getByRole('list', { name: 'Valores recebidos por dia' })
    const cartoes = totais.map((rotulo) =>
      carteira.getByText(rotulo, { exact: true }).locator('..'),
    )

    await expect(grafico).toBeVisible()
    const iniciais = await Promise.all(cartoes.map((cartao) => cartao.innerText()))
    const recebimentos = await valores.innerText()

    await periodo.click()
    for (const opcao of ['7 dias', '15 dias', '30 dias', 'Total']) {
      await expect(page.getByRole('option', { name: opcao, exact: true })).toBeVisible()
    }
    await page.getByRole('option', { name: '7 dias', exact: true }).click()
    for (const [indice, cartao] of cartoes.entries()) {
      await expect(cartao).not.toHaveText(iniciais[indice], { useInnerText: true })
    }
    await expect(grafico).toBeVisible()
    await expect(valores).not.toHaveText(recebimentos, { useInnerText: true })

    await periodo.click()
    await page.getByRole('option', { name: '30 dias', exact: true }).click()
    await expect(cartoes[0]).toHaveText(iniciais[0], { useInnerText: true })
    await expect(valores).toHaveText(recebimentos, { useInnerText: true })
    await cedente.click()
    await page.getByRole('option', { name: 'Faturamento principal' }).click()

    for (const [indice, cartao] of cartoes.entries()) {
      await expect(cartao).not.toHaveText(iniciais[indice], { useInnerText: true })
    }
    await expect(grafico).toBeVisible()
    await expect(valores).not.toHaveText(recebimentos, { useInnerText: true })
  })

  test('H8.1-c abre boletos dos próximos vencimentos e dos maiores atrasos', async ({ page }) => {
    const vencimentos = page.getByRole('region', { name: 'Próximos vencimentos' })
    const atrasos = page.getByRole('region', { name: 'Maiores pagadores em atraso' })
    const proximos = vencimentos.getByRole('link', { name: /boleto \d+/ })
    const maiores = atrasos.getByRole('link', { name: /boleto de maior valor em atraso/ })

    await expect(proximos).toHaveCount(5)
    await expect(maiores).toHaveCount(5)
    await expect(atrasos.getByRole('heading', { name: 'Atrasos por grupo' })).toBeVisible()
    for (const lista of [proximos, maiores]) {
      const link = lista.first()
      await expect(link).toHaveAttribute('href', /^\/banco\/cobranca\/gestao\/atlas-boleto-\d+$/)
      const destino = await link.getAttribute('href')
      await link.click()
      await expect(page).toHaveURL((url) => url.pathname === destino)
      await page.goBack()
    }
  })

  test('H8.1-d ocultar valores esconde totais, listas e gráfico', async ({ page }) => {
    const carteira = page.getByRole('region', { name: 'Resumo da carteira' })
    const grafico = carteira.getByRole('img', { name: 'Gráfico de recebimentos por dia' })
    await expect(grafico).toBeVisible()
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(grafico).toHaveCount(0)
    await expect(carteira.getByText('Valores ocultos', { exact: true })).toBeVisible()
    await expect(carteira.getByLabel('Quantidade oculta')).toHaveCount(3)
    await expect(carteira.getByLabel('Valor oculto').first()).toBeVisible()
    await expect(carteira).not.toContainText(/R\$\s*[\d.]+,\d{2}/)
    await page.getByRole('button', { name: 'Mostrar valores' }).click()
    await expect(grafico).toBeVisible()
  })
})
