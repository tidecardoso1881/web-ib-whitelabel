import type { Page } from '@playwright/test'
import { entrarDireto, expect, test } from '../support/fixtures'

// H12.0 Menu do usuário e encerrar sessão (cartão P13).
const menuDoUsuario = (page: Page) => page.getByRole('button', { name: /^Menu de / })

test.describe('H12.0 Menu do usuário', () => {
  test('H12.0-b o menu do avatar tem os itens do protótipo, nesta ordem', async ({ page }) => {
    await entrarDireto(page, '/banco')
    await menuDoUsuario(page).click()
    const itens = await page.getByRole('menuitem').allInnerTexts()
    const nomes = itens.map((i) => i.trim())
    const ordem = [
      'Meu perfil',
      'Dados cadastrais',
      'Segurança',
      'Gestão de acessos',
      'Editar marca',
      'Trocar de conta',
      'Encerrar sessão',
    ]
    for (const nome of ordem) expect(nomes).toContain(nome)
    expect(ordem.map((n) => nomes.indexOf(n))).toEqual(
      [...ordem.map((n) => nomes.indexOf(n))].sort((a, b) => a - b),
    )
  })

  test('H12.0-c cada item do menu leva à tela certa', async ({ page }) => {
    await entrarDireto(page, '/banco')
    const telas: [string, RegExp][] = [
      ['Meu perfil', /\/banco\/conta\/perfil$/],
      ['Dados cadastrais', /\/banco\/conta\/dados$/],
      ['Segurança', /\/banco\/conta\/seguranca$/],
      ['Gestão de acessos', /\/banco\/conta\/acessos$/],
    ]
    for (const [nome, endereco] of telas) {
      await menuDoUsuario(page).click()
      await page.getByRole('menuitem', { name: nome }).click()
      await expect(page).toHaveURL(endereco)
      await expect(page.getByRole('heading', { level: 1, name: nome })).toBeVisible()
    }
  })

  test('H12.0-a encerrar a sessão pede confirmação, volta ao login e a sessão some', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco')
    await menuDoUsuario(page).click()
    await page.getByRole('menuitem', { name: 'Encerrar sessão' }).click()
    const pergunta = page.getByRole('alertdialog', { name: 'Deseja encerrar a sessão?' })
    await pergunta.getByRole('button', { name: 'Continuar no banco' }).click()
    await expect(page).toHaveURL(/\/banco$/)

    await menuDoUsuario(page).click()
    await page.getByRole('menuitem', { name: 'Encerrar sessão' }).click()
    await pergunta.getByRole('button', { name: 'Encerrar sessão' }).click()
    await expect(page).toHaveURL(/\/entrar$/)
    await page.goto('/banco')
    await expect(page).toHaveURL(/\/entrar$/)
  })
})
