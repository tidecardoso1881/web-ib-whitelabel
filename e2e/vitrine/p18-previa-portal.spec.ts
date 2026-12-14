import type { Page } from '@playwright/test'
import { expect, semRolagemLateral, test, violacoesDeAcessibilidade } from '../support/fixtures'

function previa(page: Page) {
  return page.frameLocator('iframe[title="Prévia do portal"]')
}

function menu(page: Page) {
  return previa(page).getByRole('navigation', { name: 'Menu principal' })
}

function armazenamento(page: Page) {
  return page.evaluate(() => ({
    local: Object.entries(localStorage).sort(),
    sessao: Object.entries(sessionStorage).sort(),
  }))
}

test('P18-a o editor exibe a Home, o cabeçalho e o rodapé do portal', async ({ page }) => {
  await page.goto('/montar')
  const portal = previa(page)
  await expect(menu(page)).toBeVisible()
  await expect(portal.getByRole('banner')).toContainText('Saldo disponível')
  await expect(portal.getByRole('heading', { name: /Olá, Marina/ })).toBeVisible()
  await expect(portal.getByRole('heading', { name: 'Extrato', exact: true })).toBeVisible()
  await expect(portal.getByRole('contentinfo')).toContainText('Avalie o internet banking')
  const size = await portal
    .locator('html')
    .evaluate(() => ({ width: innerWidth, height: innerHeight }))
  expect(size).toEqual({ width: 1440, height: 900 })
  await semRolagemLateral(page)
})

test('P18-b o menu abre as cinco telas e mantém as operações inertes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ib:recursos-perfil', 'comercial'))
  await page.goto('/montar')
  const portal = previa(page)
  const main = portal.getByRole('main')
  for (const name of ['Pix', 'Extrato', 'Cobrança', 'Cartões']) {
    await menu(page).getByRole('button', { name, exact: true }).click()
    await expect(main.getByRole('heading', { name, exact: true, level: 1 })).toBeVisible()
    await expect(menu(page).getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    if (name === 'Pix') {
      await expect(main.getByRole('button', { name: 'Enviar Pix', exact: true })).toBeDisabled()
      await expect(
        main.getByRole('button', { name: 'Organizar atalhos', exact: true }),
      ).toBeDisabled()
      await main.getByRole('link', { name: 'Gerir chaves Pix' }).click()
      await expect(main.getByText('Na prévia é só para olhar')).toBeVisible()
    }
    if (name === 'Cobrança')
      await expect(main.getByRole('button', { name: 'Emitir boleto' })).toBeDisabled()
  }
  await menu(page).getByRole('button', { name: 'Limites' }).click()
  await expect(main.getByText('No seu banco, esta área vem completa')).toBeVisible()
  await menu(page).getByRole('button', { name: 'Início' }).click()
  await expect(main.getByRole('heading', { name: /Olá, Marina/ })).toBeVisible()
  for (const name of ['Organizar tela', 'Demonstração', /Menu de Marina Duarte/, /^Notificações/]) {
    await expect(portal.getByRole('button', { name })).toBeDisabled()
  }
  await expect(page).toHaveURL(/\/montar$/)
})

test('P18-c cor, logo, fundo, fonte e tema mudam no mesmo documento', async ({ page }) => {
  await page.goto('/montar')
  const portal = previa(page)
  const html = portal.locator('html')
  await expect(menu(page)).toBeVisible()
  await html.evaluate((element) => element.setAttribute('data-documento-original', 'sim'))

  await page.getByLabel(/^Cor principal/).fill('#c82036')
  await expect(html).toHaveCSS('--ib-brand-fill', '#c82036', { timeout: 1000 })

  await page.getByLabel('Enviar logo normal').setInputFiles({
    name: 'logo-teste.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="black"/></svg>',
    ),
  })
  await expect(portal.locator('aside img')).toHaveAttribute(
    'src',
    /^data:image\/svg\+xml;base64,/,
    { timeout: 1000 },
  )

  await page.getByText('Montserrat', { exact: true }).click()
  await expect(html).toHaveCSS('--ib-font-brand', /Montserrat/, { timeout: 1000 })
  await page.getByText('Escuro', { exact: true }).click()
  await expect(html).toHaveAttribute('data-theme', 'dark', { timeout: 1000 })
  await page.getByText('Cor sólida', { exact: true }).click()
  await page.getByLabel('Cor do fundo').fill('#223344')
  await expect(portal.getByTestId('fundo')).toHaveCSS('background-color', 'rgb(34, 51, 68)', {
    timeout: 1000,
  })
  await page.getByText('Claro', { exact: true }).click()
  await expect(html).toHaveAttribute('data-theme', 'light', { timeout: 1000 })
  await expect(html).toHaveAttribute('data-documento-original', 'sim')
})

test('P18-d a prévia abre sem login e preserva chaves e valores do navegador', async ({ page }) => {
  await page.goto('/')
  const antes = await armazenamento(page)
  await page.goto('/previa/portal')
  await expect(page.getByRole('heading', { name: /Olá, Marina/ })).toBeVisible()
  const lateral = page.getByRole('navigation', { name: 'Menu principal' })
  for (const name of ['Pix', 'Extrato', 'Cobrança', 'Cartões', 'Início']) {
    await lateral.getByRole('button', { name, exact: true }).click()
    await expect(lateral.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
  }
  expect(await armazenamento(page)).toEqual(antes)

  await page.goto('/montar')
  await expect(menu(page)).toBeVisible()
  const noEditor = await armazenamento(page)
  await menu(page).getByRole('button', { name: 'Pix', exact: true }).click()
  await expect(previa(page).getByRole('heading', { name: 'Pix', exact: true })).toBeVisible()
  expect(await armazenamento(page)).toEqual(noEditor)
})

test('P18-f o fundo preserva a área aberta e o editor passa no axe', async ({ page }) => {
  const erros: string[] = []
  page.on('pageerror', (erro) => erros.push(erro.message))
  page.on('console', (mensagem) => {
    if (mensagem.type() === 'error') erros.push(mensagem.text())
  })
  await page.goto('/montar')
  await menu(page).getByRole('button', { name: 'Pix', exact: true }).click()
  await page.getByRole('button', { name: 'Ver só o fundo' }).click()
  await expect(previa(page).getByTestId('fundo').filter({ visible: true })).toHaveCount(1)
  await expect(menu(page)).toBeHidden()
  await page.getByRole('button', { name: 'Mostrar o conteúdo' }).click()
  await expect(menu(page).getByRole('button', { name: 'Pix', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(previa(page).getByRole('heading', { name: 'Pix', exact: true })).toBeVisible()
  expect(await violacoesDeAcessibilidade(page)).toEqual([])
  expect(erros).toEqual([])
})
