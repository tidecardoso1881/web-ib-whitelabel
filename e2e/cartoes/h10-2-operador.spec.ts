import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

// H10.2 Cartão e compras. Cartões da carga inicial: cartao-1 (Marina, ativo),
// cartao-4 (Carlos, bloqueado), cartao-5 (Helena, a caminho).
test.describe('H10.2 Cartão e compras', () => {
  test('H10.2-a mostra o cartão, o limite, o gasto e as compras por dia, sem violações de acessibilidade', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-1')
    await expect(page.getByRole('heading', { level: 1, name: 'Cartão final 4821' })).toBeVisible()
    const trilha = page.getByRole('navigation', { name: 'Você está em' })
    await expect(trilha).toContainText('Início')
    await expect(trilha).toContainText('Cartões')
    await expect(trilha).toContainText('Cartão final 4821')
    await expect(
      page.getByRole('img', { name: /Cartão físico final 4821 de Marina Duarte/ }),
    ).toBeVisible()
    const resumo = page.getByRole('region', { name: 'Resumo do cartão' })
    await expect(resumo.getByText('Limite', { exact: true })).toBeVisible()
    await expect(resumo.getByText('Gasto do mês')).toBeVisible()
    await expect(page.getByText(/Total do dia/).first()).toBeVisible()
    await expect(page.getByText(/Parcela \d de \d|À vista/).first()).toBeVisible()
    // label-content-name-mismatch: botão do avatar ("MD" x "Menu de ..."), achado antigo da base.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H10.2-a cartão a caminho mostra as etapas no lugar das compras', async ({ page }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-5')
    await expect(page.getByRole('heading', { level: 1, name: 'Cartão final 3017' })).toBeVisible()
    await expect(page.getByRole('list', { name: 'Etapas da entrega do cartão' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Compras' })).toHaveCount(0)
  })

  test('H10.2-a cartão inexistente mostra "Não encontramos esse cartão" e volta a Cartões', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-99')
    await expect(page.getByText('Não encontramos esse cartão')).toBeVisible()
    await page.getByRole('link', { name: 'Voltar para Cartões' }).click()
    await expect(page).toHaveURL(/\/banco\/cartoes$/)
  })

  test('H10.2-b o período e a categoria ajustam a lista e "Limpar filtros" desfaz', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-1')
    await expect(page.getByText(/Total do dia/).first()).toBeVisible()
    const atual = await page.getByText(/Total do dia/).count()

    await page.getByRole('radio', { name: 'Mês anterior' }).click()
    await expect(page.getByRole('radio', { name: 'Mês anterior' })).toBeChecked()
    await expect(page.getByText(/Total do dia/).first()).toBeVisible()

    // No mês anterior o cartão não tem compras de Serviços.
    await page.getByRole('combobox', { name: 'Categoria' }).click()
    await page.getByRole('option', { name: 'Serviços' }).click()
    await expect(page.getByText('Nenhuma compra encontrada')).toBeVisible()

    await page.getByRole('button', { name: 'Limpar filtros' }).click()
    await expect(page.getByText('Nenhuma compra encontrada')).toHaveCount(0)
    await expect(page.getByRole('radio', { name: 'Mês atual' })).toBeChecked()
    await expect(page.getByText(/Total do dia/)).toHaveCount(atual)
  })
})
