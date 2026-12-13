import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

// H10.1 Visão master dos cartões (gestao-projeto/produto/epicos/E10-cartoes.md). Conta Atlas:
// 6 cartões fictícios (src/servicos/simulado/cartoes.ts), um bloqueado e um a caminho (Enviado).
const CARTOES = '/banco/cartoes'

test.describe('H10.1 Cartões da empresa (visão master)', () => {
  test('H10.1-a mostra o resumo e os 6 cartões, e cada um leva ao detalhe', async ({ page }) => {
    await entrarDireto(page, CARTOES)
    await expect(page.getByRole('heading', { level: 1, name: 'Cartões' })).toBeVisible()
    const resumo = page.getByRole('region', { name: 'Resumo dos cartões' })
    for (const nome of ['Limite total', 'Usado', 'Disponível', 'Fatura atual'])
      await expect(resumo.getByText(nome, { exact: true })).toBeVisible()
    await expect(resumo.getByText(/Vence em \d{2}\/\d{2}\/\d{4}/)).toBeVisible()

    const tabela = page.getByRole('table', { name: 'Cartões da empresa' })
    await expect(tabela.getByRole('row')).toHaveCount(7)
    await expect(tabela.getByText('•••• 4821')).toBeVisible()
    await expect(tabela.getByText('Bloqueado')).toBeVisible()
    await expect(tabela.getByText('A caminho')).toBeVisible()
    await expect(tabela.getByText('Virtual').first()).toBeVisible()

    await tabela.getByRole('link', { name: 'Ver cartão final 4821, Marina Duarte' }).click()
    await expect(page).toHaveURL(/\/banco\/cartoes\/cartao\/cartao-1$/)
  })

  test('H10.1-b a busca pelo portador e o filtro por situação ajustam a lista', async ({
    page,
  }) => {
    await entrarDireto(page, CARTOES)
    const tabela = page.getByRole('table', { name: 'Cartões da empresa' })
    await expect(tabela.getByRole('row')).toHaveCount(7)

    await page.getByRole('searchbox', { name: 'Buscar cartão pelo portador' }).fill('rafael')
    await expect(tabela.getByRole('row')).toHaveCount(2)
    await expect(tabela.getByText('Rafael Mendes')).toBeVisible()

    await page.getByRole('searchbox', { name: 'Buscar cartão pelo portador' }).fill('zzzz-nada')
    await expect(page.getByText('Nenhum cartão encontrado')).toBeVisible()
    await page.getByRole('button', { name: 'Limpar filtros' }).click()
    await expect(tabela.getByRole('row')).toHaveCount(7)

    await page.getByRole('combobox', { name: 'Situação' }).click()
    await page.getByRole('option', { name: 'Bloqueado' }).click()
    await expect(tabela.getByRole('row')).toHaveCount(2)
    await expect(tabela.getByText('Carlos Nunes')).toBeVisible()
  })

  test('H10.1-c o cartão a caminho mostra as etapas, com a atual marcada', async ({ page }) => {
    await entrarDireto(page, CARTOES)
    const bloco = page.getByRole('region', { name: 'Cartão a caminho' })
    await expect(bloco.getByText('Helena Barros')).toBeVisible()
    const etapas = bloco.getByRole('list', { name: 'Etapas da entrega do cartão' })
    for (const nome of ['Pedido', 'Produção', 'Enviado', 'Entregue'])
      await expect(etapas.getByText(nome)).toBeVisible()
    await expect(etapas.getByRole('listitem').filter({ hasText: 'Enviado' })).toHaveAttribute(
      'aria-current',
      'step',
    )
    await expect(etapas.getByText('(etapa atual)')).toHaveCount(1)
  })

  test('H10.1-d a tela passa na checagem de acessibilidade', async ({ page }) => {
    await entrarDireto(page, CARTOES)
    await expect(page.getByRole('table', { name: 'Cartões da empresa' })).toBeVisible()
    // label-content-name-mismatch: botão do avatar ("MD" x "Menu de ..."), achado antigo da base.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H10.1-e se o serviço falha, mostra o aviso padrão e "Tentar de novo" recarrega', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('ib:servicos-falha', 'cartoes'))
    await entrarDireto(page, CARTOES)
    await expect(page.getByText('Não foi possível carregar os dados')).toBeVisible()
    await page.evaluate(() => localStorage.removeItem('ib:servicos-falha'))
    await page.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(page.getByRole('table', { name: 'Cartões da empresa' })).toBeVisible()
  })

  test('H10.1-f com o recurso bloqueado, a rota mostra "Disponível na versão completa"', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('ib:recursos-config', '{"versao":1,"bloqueados":["cartoes"]}'),
    )
    await entrarDireto(page, CARTOES)
    await expect(page.getByRole('heading', { name: 'Disponível na versão completa' })).toBeVisible()
    await expect(page.getByRole('table', { name: 'Cartões da empresa' })).toHaveCount(0)
  })
})
