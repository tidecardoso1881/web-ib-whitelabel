import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

// H13.1 Botão "Quero o meu banco" (gestao-projeto/produto/epicos/E13-contato.md).
test.describe('H13.1 Botão "Quero o meu banco"', () => {
  test('H13.1-a o botão aparece no portal e no editor, sem cobrir o rodapé', async ({ page }) => {
    await entrarDireto(page, '/banco')
    const botao = page.getByRole('button', { name: 'Quero o meu banco' })
    await expect(botao).toBeVisible()
    const caixa = (await botao.boundingBox())!
    const rodape = (await page.getByRole('contentinfo').boundingBox())!
    expect(caixa.y + caixa.height, 'o botão cobre o rodapé').toBeLessThanOrEqual(rodape.y)

    await page.goto('/montar')
    await expect(page.getByRole('button', { name: 'Quero o meu banco' })).toBeVisible()
  })

  test('P24-3a a página inicial abre o formulário de contato na mesma tela', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Quero o meu banco' }).click()
    const painel = page.getByRole('dialog', { name: 'Quero o meu banco' })
    await expect(painel.getByRole('textbox', { name: 'Nome' })).toBeVisible()
    await expect(page).toHaveURL('/')
  })

  test('H13.1-b abre o formulário num painel lateral, sem sair da tela', async ({ page }) => {
    await entrarDireto(page, '/banco')
    await page.getByRole('button', { name: 'Quero o meu banco' }).click()
    const painel = page.getByRole('dialog', { name: 'Quero o meu banco' })
    await expect(painel).toBeVisible()
    await expect(painel.getByRole('textbox', { name: 'Nome' })).toBeVisible()
    await expect(page).toHaveURL(/\/banco$/)
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
  })
})
