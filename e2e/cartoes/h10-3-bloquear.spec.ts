import type { Page } from '@playwright/test'
import { digitarToken, entrarDireto, expect, test } from '../support/fixtures'

// H10.3 Bloquear cartão. cartao-1 (ativo) e cartao-4 (bloqueado) da carga inicial.
async function senha(page: Page) {
  const dialogo = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = dialogo.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await dialogo.getByRole('button', { name: 'Confirmar' }).click()
}

test.describe('H10.3 Bloquear cartão', () => {
  test('H10.3-a bloqueia um cartão ativo com senha e token, vira Bloqueado e avisa', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-1')
    const resumo = page.getByRole('region', { name: 'Resumo do cartão' })
    await expect(resumo.getByText('Ativo')).toBeVisible()
    await page.getByRole('button', { name: 'Bloquear' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    await expect(page.getByText('Cartão bloqueado').first()).toBeVisible()
    await expect(resumo.getByText('Bloqueado')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Desbloquear' })).toBeVisible()
  })

  test('H10.3-b desbloqueia um cartão bloqueado com token e volta a Ativo', async ({ page }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-4')
    const resumo = page.getByRole('region', { name: 'Resumo do cartão' })
    await expect(resumo.getByText('Bloqueado')).toBeVisible()
    await page.getByRole('button', { name: 'Desbloquear' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    await expect(page.getByText('Cartão desbloqueado').first()).toBeVisible()
    await expect(resumo.getByText('Ativo')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Bloquear' })).toBeVisible()
  })

  test('H10.3-a o token recusado (000000) não bloqueia o cartão', async ({ page }) => {
    await entrarDireto(page, '/banco/cartoes/cartao/cartao-1')
    await page.getByRole('button', { name: 'Bloquear' }).click()
    await senha(page)
    await digitarToken(page, '000000')
    await expect(page.getByText(/Token inválido ou expirado/)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(
      page.getByRole('region', { name: 'Resumo do cartão' }).getByText('Ativo'),
    ).toBeVisible()
  })
})
