import type { Page } from '@playwright/test'
import { expect, semRolagemLateral, test, violacoesDeAcessibilidade } from '../support/fixtures'

const areas = ['Início', 'Pix', 'Transferências e pagamentos', 'Crédito', 'Ajuda']
const aviso = 'Na prévia é só para olhar'

function previa(page: Page) {
  return page.getByRole('region', { name: 'Prévia do portal', exact: true })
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
  await expect(portal.locator('header').first()).toContainText('Saldo disponível')
  await expect(portal.getByRole('heading', { name: /Olá, Marina/ })).toBeVisible()
  await expect(portal.getByRole('heading', { name: 'Extrato', exact: true })).toBeVisible()
  await expect(portal.locator('footer')).toContainText('Avalie o internet banking')
  await expect(page.locator('iframe')).toHaveCount(0)
  const size = await portal.evaluate((el) => ({ width: el.clientWidth, height: el.clientHeight }))
  expect(size).toEqual({ width: 1440, height: 900 })
  await semRolagemLateral(page)
})

test('P18b-a o menu abre somente as cinco áreas do recorte, na ordem', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ib:recursos-perfil', 'comercial'))
  await page.goto('/montar')
  const portal = previa(page)
  const main = portal.getByRole('region', { name: 'Conteúdo da prévia' })
  await expect(menu(page).getByRole('list').getByRole('listitem')).toHaveText(areas)
  for (const name of areas.slice(1)) {
    await menu(page).getByRole('button', { name, exact: true }).click()
    await expect(main.getByRole('heading', { name, exact: true, level: 1 })).toBeVisible()
    await expect(menu(page).getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
  }
  await menu(page).getByRole('button', { name: 'Início' }).click()
  await expect(main.getByRole('heading', { name: /Olá, Marina/ })).toBeVisible()
  for (const name of ['Demonstração', /Menu de Marina Duarte/, /^Notificações/]) {
    await expect(portal.getByRole('button', { name })).toBeDisabled()
  }
  await expect(page).toHaveURL(/\/montar$/)
})

test('P18b-b Pix só oferece Receber Pix e Transferências só oferece TED', async ({ page }) => {
  await page.goto('/montar')
  const main = previa(page).getByRole('region', { name: 'Conteúdo da prévia' })
  await menu(page).getByRole('button', { name: 'Pix', exact: true }).click()
  const atalhosPix = main.getByRole('navigation', { name: 'Atalhos do Pix' }).getByRole('button')
  await expect(atalhosPix).toHaveText(['Receber Pix'])
  for (const name of ['Enviar', 'Minhas chaves', 'Fluxo de caixa Pix', 'Resumo das transações']) {
    await expect(main.getByRole('heading', { name, exact: true })).toBeVisible()
  }
  await atalhosPix.click()
  await expect(main.getByRole('heading', { name: 'Cobrar com QR Code', level: 1 })).toBeVisible()
  await expect(main.getByLabel('Chave para receber')).toBeVisible()
  await expect(menu(page).getByRole('button', { name: 'Pix', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )

  await menu(page).getByRole('button', { name: 'Transferências e pagamentos' }).click()
  const atalhosTransferencias = main
    .getByRole('list', { name: 'Atalhos de transferências e pagamentos' })
    .getByRole('button')
  await expect(atalhosTransferencias).toHaveText(['TED'])
  await atalhosTransferencias.click()
  await expect(main.getByRole('heading', { name: /TED/, level: 1 })).toBeVisible()
  await expect(main.getByLabel('Finalidade')).toBeVisible()
})

test('P18b-c bloqueia ações na Home, no Pix, na TED, no Crédito e na Ajuda', async ({ page }) => {
  await page.goto('/montar')
  const lateral = menu(page)
  const main = previa(page).getByRole('region', { name: 'Conteúdo da prévia' })
  const antes = await armazenamento(page)
  const confiraAviso = async () => {
    await expect(main.getByText(aviso, { exact: true })).toBeVisible()
    await main.getByRole('button', { name: 'Fechar aviso' }).click()
  }

  await expect(main.getByRole('button', { name: 'Organizar tela' })).toHaveCount(0)
  await expect(main.locator('[aria-roledescription="alça de mover"]')).toHaveCount(0)
  for (const name of ['Abrir Extrato', 'Abrir Pix']) {
    await main.getByRole('link', { name, exact: true }).first().click()
    await confiraAviso()
    await expect(main.getByRole('heading', { name: /Olá, Marina/ })).toBeVisible()
  }

  await lateral.getByRole('button', { name: 'Pix', exact: true }).click()
  await main.getByRole('link', { name: 'Gerir chaves Pix' }).click()
  await confiraAviso()
  await main.getByRole('button', { name: 'Receber Pix' }).click()
  await main.getByRole('button', { name: 'Gerar QR Code' }).click()
  await confiraAviso()
  await expect(main.getByText('Nenhum QR Code gerado agora')).toBeVisible()

  await lateral.getByRole('button', { name: 'Transferências e pagamentos' }).click()
  await main.getByRole('button', { name: 'TED', exact: true }).click()
  await main.getByRole('button', { name: 'Continuar' }).click()
  await confiraAviso()
  await expect(main.getByLabel('Finalidade')).toBeVisible()
  await expect(main.getByRole('button', { name: 'Confirmar', exact: true })).toHaveCount(0)

  await lateral.getByRole('button', { name: 'Crédito', exact: true }).click()
  await main.getByRole('button', { name: 'Ver contratos' }).click()
  await confiraAviso()
  await expect(main.getByRole('heading', { name: 'Crédito', level: 1 })).toBeVisible()

  await lateral.getByRole('button', { name: 'Ajuda', exact: true }).click()
  await main.getByRole('searchbox', { name: 'Buscar na Ajuda' }).fill('limite')
  const nome = 'Qual é o limite do Pix à noite?'
  const pergunta = main.getByRole('button', { name: nome })
  await expect(pergunta).toHaveAttribute('aria-expanded', 'true')
  await pergunta.click()
  await expect(pergunta).toHaveAttribute('aria-expanded', 'false')
  await pergunta.click()
  await expect(pergunta).toHaveAttribute('aria-expanded', 'true')
  const voto = main
    .getByRole('region', { name: nome })
    .getByRole('button', { name: 'Ajudou', exact: true })
  await voto.click()
  await confiraAviso()
  await expect(voto).toHaveAttribute('aria-pressed', 'false')
  await pergunta.click()
  await expect(pergunta).toHaveAttribute('aria-expanded', 'false')
  expect(await armazenamento(page)).toEqual(antes)
})

test('P18-c cor, logo, fundo, fonte e tema mudam no mesmo documento', async ({ page }) => {
  await page.goto('/montar')
  const portal = previa(page)
  const html = portal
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
  const pedidos: string[] = []
  page.on('request', (r) => {
    if (/^\/(?:__ib|previa)(?:\/|$)/.test(new URL(r.url()).pathname)) pedidos.push(r.url())
  })
  await page.goto('/')
  const antes = await armazenamento(page)
  await page.goto('/montar')
  await expect(page.getByRole('heading', { name: /Olá, Marina/ })).toBeVisible()
  const lateral = menu(page)
  for (const name of [...areas.slice(1), 'Início']) {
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
  expect(pedidos).toEqual([])
  await expect(page).toHaveURL(/\/montar$/)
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
