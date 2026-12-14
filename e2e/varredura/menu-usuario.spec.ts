import type { Page } from '@playwright/test'
import { entrarDireto, expect, test } from '../support/fixtures'

/**
 * P17 Varredura de demonstração: menu do usuário (avatar) e sino. Cada item abre a tela certa sem
 * erro de página nem de console, e "Encerrar sessão" volta ao login.
 */
const TEXTOS_DE_ERRO =
  /Não foi possível carregar|Algo deu errado|Página não encontrada|Unexpected Application Error|Something went wrong/

function vigiar(page: Page) {
  const erros: string[] = []
  page.on('pageerror', (erro) => erros.push(`pageerror: ${erro.message}`))
  page.on('console', (mensagem) => {
    if (mensagem.type() === 'error') erros.push(`console: ${mensagem.text()}`)
  })
  return erros
}

const avatar = (page: Page) => page.getByRole('button', { name: /^Menu de / })

async function conferir(page: Page, erros: string[], destino: string, titulo: RegExp) {
  await expect(page.getByRole('heading', { level: 1, name: titulo }).first(), destino).toBeVisible()
  await expect(page.getByText(TEXTOS_DE_ERRO), `${destino}: tela de erro`).toHaveCount(0)
  expect(erros.splice(0), `${destino}: erros de console`).toEqual([])
}

test.describe('P17 Menu do usuário', () => {
  const itens = [
    ['Meu perfil', /\/banco\/conta\/perfil$/, /Meu perfil|Perfil/],
    ['Dados cadastrais', /\/banco\/conta\/dados$/, /Dados cadastrais/],
    ['Segurança', /\/banco\/conta\/seguranca$/, /Segurança/],
    ['Gestão de acessos', /\/banco\/conta\/acessos$/, /Gestão de acessos|Acessos/],
  ] as const

  for (const [rotulo, url, titulo] of itens) {
    test(`P17-b ${rotulo}: abre pelo avatar sem erro`, async ({ page }) => {
      const erros = vigiar(page)
      await entrarDireto(page, '/banco')
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      erros.splice(0)
      await avatar(page).click()
      await page.getByRole('menuitem', { name: rotulo }).click()
      await expect(page).toHaveURL(url)
      await conferir(page, erros, `avatar > ${rotulo}`, titulo)
    })
  }

  test('P17-b o sino leva a Notificações sem erro', async ({ page }) => {
    const erros = vigiar(page)
    await entrarDireto(page, '/banco')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    erros.splice(0)
    await page
      .getByRole('button', { name: /Notificações/ })
      .first()
      .click()
    await page.getByRole('button', { name: /Ver todas/ }).click()
    await expect(page).toHaveURL(/\/banco\/conta\/notificacoes$/)
    await conferir(page, erros, 'sino > Notificações', /Notificações/)
  })

  test('P17-b Trocar de conta abre a escolha de conta sem erro', async ({ page }) => {
    const erros = vigiar(page)
    await entrarDireto(page, '/banco')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    erros.splice(0)
    await avatar(page).click()
    await page.getByRole('menuitem', { name: 'Trocar de conta' }).click()
    await expect(page).toHaveURL(/\/entrar\/conta$/)
    await expect(page.getByText(TEXTOS_DE_ERRO)).toHaveCount(0)
    expect(erros.splice(0), 'avatar > Trocar de conta: erros de console').toEqual([])
  })

  test('P17-b Encerrar sessão volta ao login', async ({ page }) => {
    const erros = vigiar(page)
    await entrarDireto(page, '/banco')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    erros.splice(0)
    await avatar(page).click()
    await page.getByRole('menuitem', { name: 'Encerrar sessão' }).click()
    await page.getByRole('button', { name: 'Encerrar sessão', exact: true }).click()
    await expect(page).toHaveURL(/\/entrar$/)
    await expect(page.getByText(TEXTOS_DE_ERRO)).toHaveCount(0)
    expect(erros.splice(0), 'Encerrar sessão: erros de console').toEqual([])
  })
})
