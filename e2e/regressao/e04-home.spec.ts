import { entrarDireto, expect, test } from '../support/fixtures'

// Regressão da Home. Hoje em develop a Home é a provisória; quando o E4 (painel de widgets)
// entrar em develop, os critérios H4.x de gestao-projeto/produto/epicos/E04-home-painel-de-widgets.md
// passam a ser cobertos aqui.
test.describe('E4 Home', () => {
  test('a Home abre em /banco com o saldo da conta escolhida', async ({ page }) => {
    await entrarDireto(page, '/banco', 'atelie-verde')
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('banner').getByText(/R\$\s?18\.204,60/)).toBeVisible()
    await expect(
      page
        .getByRole('navigation', { name: 'Menu principal' })
        .getByRole('button', { name: 'Início' }),
    ).toHaveAttribute('aria-current', 'page')
  })
})
