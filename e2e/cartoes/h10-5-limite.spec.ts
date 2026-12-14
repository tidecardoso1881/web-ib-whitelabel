import type { Page } from '@playwright/test'
import { digitarToken, entrarDireto, expect, test } from '../support/fixtures'

// H10.5 Limite por cartão. Limite total da empresa: R$ 250.000,00; hoje os 6 cartões somam
// R$ 190.000,00, então um cartão só passa do total se o novo limite for alto demais.
const CARTOES = '/banco/cartoes'

async function senha(page: Page) {
  const dialogo = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = dialogo.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await dialogo.getByRole('button', { name: 'Confirmar' }).click()
}

async function abrirAjuste(page: Page) {
  await entrarDireto(page, CARTOES)
  await page
    .getByRole('button', { name: 'Ajustar limite do cartão final 4821, Marina Duarte' })
    .click()
  const painel = page.getByRole('dialog', { name: 'Ajustar limite' })
  await expect(painel.getByText('Limite atual')).toBeVisible()
  return painel
}

test.describe('H10.5 Limite por cartão', () => {
  test('H10.5-a cartão a caminho não ajusta o limite', async ({ page }) => {
    await entrarDireto(page, CARTOES)
    await expect(
      page.getByRole('button', { name: /Ajustar limite \(indisponível\).*final 3017/ }),
    ).toBeDisabled()
    await expect(
      page.getByRole('button', { name: 'Ajustar limite do cartão final 4821, Marina Duarte' }),
    ).toBeEnabled()
  })

  test('H10.5-b o novo limite, confirmado com token, aparece na lista', async ({ page }) => {
    const painel = await abrirAjuste(page)
    const campo = painel.getByRole('textbox', { name: 'Novo limite' })
    await campo.fill('55000')
    await expect(campo).toHaveValue('550,00')
    await campo.fill('5500000')
    await expect(campo).toHaveValue('55.000,00')
    await painel.getByRole('button', { name: 'Confirmar novo limite' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    await expect(page.getByText('Limite atualizado').first()).toBeVisible()
    await expect(painel).toHaveCount(0)
    const linha = page.getByRole('row').filter({ hasText: 'Marina Duarte' })
    await expect(linha).toContainText(/R\$\s?55\.000,00/)
  })

  test('H10.5-c a soma acima do limite total é recusada e o erro aparece no campo', async ({
    page,
  }) => {
    const painel = await abrirAjuste(page)
    const campo = painel.getByRole('textbox', { name: 'Novo limite' })
    await campo.fill('20000000')
    await painel.getByRole('button', { name: 'Confirmar novo limite' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    await expect(painel.getByText(/passa do limite total da empresa/).first()).toBeVisible()
    await expect(campo).toHaveAttribute('aria-invalid', 'true')
  })

  test('H10.5-d token recusado não muda o limite', async ({ page }) => {
    const painel = await abrirAjuste(page)
    await painel.getByRole('textbox', { name: 'Novo limite' }).fill('5500000')
    await painel.getByRole('button', { name: 'Confirmar novo limite' }).click()
    await senha(page)
    const token = await digitarToken(page, '000000')
    await expect(token.getByText(/Token inválido/)).toBeVisible()
    await page.keyboard.press('Escape')
    await painel.getByRole('button', { name: 'Cancelar' }).click()
    const linha = page.getByRole('row').filter({ hasText: 'Marina Duarte' })
    await expect(linha).toContainText(/R\$\s?60\.000,00/)
  })
})
