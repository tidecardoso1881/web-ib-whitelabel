import type { Page } from '@playwright/test'
import { wcagContrast } from 'culori'
import { encodeBrand, parseBrand } from '@ib/tema'
import { entrarDireto, expect, semRolagemLateral, test } from '../support/fixtures'

const fill = '#3cc8c1'

function navigation(page: Page) {
  return page.getByRole('navigation', { name: 'Design system', exact: true })
}

function scope(page: Page) {
  return page.locator('.ib-sinergia')
}

async function montarMarca(page: Page) {
  await entrarDireto(page, '/montar')
  await page.getByLabel(/^Cor principal/).fill('#c82036')
  await expect(page.locator('html')).toHaveCSS('--ib-brand-fill', '#c82036')
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('ib-brand-v2')))
    .toContain('#C82036')
}

async function marcaSalva(page: Page) {
  return page.evaluate(() => ({
    marca: localStorage.getItem('ib-brand-v2'),
    css: localStorage.getItem('ib-brand-css-v2'),
  }))
}

test('P15-a o catálogo tem cores, fundo e tipografia Sinergia com o banco neutro', async ({
  page,
  tema,
}) => {
  await page.goto('/componentes')
  await expect(page.locator('html')).toHaveCSS('--ib-brand-fill', '#b5b5b5')
  await expect(scope(page)).toHaveCSS('--ib-brand-fill', fill)
  await expect(scope(page)).toHaveCSS('font-family', /Montserrat/)
  await expect(
    page.getByRole('heading', { name: 'Biblioteca de componentes', level: 1 }),
  ).toHaveCSS('font-size', '30px')
  const example = page.getByRole('article', { name: 'Botão', exact: true })
  await expect(example.getByRole('button', { name: 'Salvar rascunho' })).toHaveCSS(
    'font-family',
    /Montserrat/,
  )
  const background = scope(page).locator('div.fixed.bg-linear-to-br')
  await expect(background).toHaveCSS('background-image', /linear-gradient/)
  if (tema === 'dark') {
    await expect(scope(page)).toHaveCSS('--ib-brand-primary', fill)
    await expect(scope(page)).toHaveCSS('--ib-bg-app', '#0b1220')
    await expect(scope(page)).toHaveCSS('--ib-bg-app-end', '#0d3b40')
    await expect(navigation(page).getByRole('link', { name: 'Tokens e marca' })).toHaveCSS(
      'color',
      'rgb(60, 200, 193)',
    )
  }
  await expect(page.getByRole('button', { name: tema === 'dark' ? 'Escuro' : 'Claro' })).toHaveCSS(
    'background-color',
    'rgb(60, 200, 193)',
  )
  await semRolagemLateral(page)
})

test('P15-b uma marca montada no editor fica fora das páginas do design system', async ({
  page,
}) => {
  await montarMarca(page)
  await page.goto('/componentes')
  await expect(page.locator('html')).toHaveCSS('--ib-brand-fill', '#c82036')
  await expect(scope(page)).toHaveCSS('--ib-brand-fill', fill)
  await navigation(page).getByRole('link', { name: 'Tokens e marca' }).click()
  await expect(scope(page)).toHaveCSS('--ib-brand-fill', fill)
  await expect(page.locator('html')).toHaveCSS('--ib-brand-fill', '#c82036')
})

test('P15-c trocar os temas e abrir um link antigo preserva a marca do visitante', async ({
  page,
  tema,
}) => {
  await montarMarca(page)
  const antes = await marcaSalva(page)
  const marca = parseBrand(JSON.parse(antes.marca ?? 'null'))
  if (!marca) throw new Error('A marca montada não foi salva')
  const codigo = await encodeBrand({ ...marca, colors: { ...marca.colors, primary: '#007755' } })

  await page.goto('/componentes')
  await page.getByRole('button', { name: tema === 'dark' ? 'Claro' : 'Escuro' }).click()
  await expect(page.locator('html')).toHaveAttribute(
    'data-theme',
    tema === 'dark' ? 'light' : 'dark',
  )
  await page.goto(`/tema#marca=${codigo}`)
  await expect(page).toHaveURL(/\/tema$/)
  await page.getByRole('button', { name: tema === 'dark' ? 'Escuro' : 'Claro' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', tema)

  await page.goto('/banco')
  await expect(page.locator('html')).toHaveCSS('--ib-brand-fill', '#c82036')
  expect(await marcaSalva(page)).toEqual(antes)
})

test('P15-d catálogo oferece apenas Escuro e Claro com contraste AA', async ({ page }) => {
  await page.goto('/componentes')
  const controle = page.getByRole('group', { name: 'Tema', exact: true })
  await expect(controle.getByRole('button')).toHaveText(['Escuro', 'Claro'])
  await expect(page.getByLabel('Marca', { exact: true })).toHaveCount(0)
  await expect(page.getByLabel('Cor principal', { exact: true })).toHaveCount(0)

  for (const nome of ['Escuro', 'Claro']) {
    const selecionado = controle.getByRole('button', { name: nome, exact: true })
    await selecionado.click()
    await expect(selecionado).toHaveAttribute('aria-pressed', 'true')
    const [texto, fundo] = await selecionado.evaluate((e) => {
      const estilo = getComputedStyle(e)
      return [estilo.color, estilo.backgroundColor]
    })
    expect(wcagContrast(texto, fundo)).toBeGreaterThanOrEqual(4.5)

    const [primaria, inicio, fim] = await scope(page).evaluate((e) => {
      const estilo = getComputedStyle(e)
      return ['--ib-brand-primary', '--ib-bg-app', '--ib-bg-app-end'].map((nome) =>
        estilo.getPropertyValue(nome).trim(),
      )
    })
    expect(wcagContrast(primaria, inicio)).toBeGreaterThanOrEqual(4.5)
    expect(wcagContrast(primaria, fim)).toBeGreaterThanOrEqual(4.5)
  }
})

test('P15-e Tokens e marca reúne logos, paleta, tipografia e tokens dos dois temas', async ({
  page,
}) => {
  await page.goto('/tema')
  await expect(page.getByRole('heading', { name: 'Tokens e marca', level: 1 })).toBeVisible()
  for (const name of [
    'Logo normal da Sinergia Soft',
    'Logo negativo da Sinergia Soft',
    'Símbolo da Sinergia Soft',
  ]) {
    await expect(page.getByRole('img', { name, exact: true })).toBeVisible()
  }
  for (const name of ['Paleta', 'Tipografia', 'Cores']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  }
  const primaryToken = page
    .getByRole('region', { name: 'Cores', exact: true })
    .getByRole('listitem')
    .filter({ has: page.getByText('brand-primary', { exact: true }) })
  await expect(primaryToken.getByText('Escuro', { exact: true })).toBeVisible()
  await expect(primaryToken.getByText('Claro', { exact: true })).toBeVisible()
  await expect(primaryToken.getByText(fill, { exact: true })).toBeVisible()
  await expect(page.getByRole('complementary', { name: 'Personalizar marca' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Layouts de login' })).toHaveCount(0)
  await semRolagemLateral(page)
})

test('P15-f links do cabeçalho e do menu administrador abrem as páginas', async ({ page }) => {
  await entrarDireto(page)
  const avatar = page.getByRole('button', { name: /^Menu de / })
  await avatar.click()
  await expect(page.getByRole('menuitem', { name: 'Recursos da demonstração' })).toBeVisible()
  await page.getByRole('menuitem', { name: 'Componentes', exact: true }).click()
  await expect(page).toHaveURL(/\/componentes$/)
  await navigation(page).getByRole('link', { name: 'Tokens e marca' }).click()
  await expect(page).toHaveURL(/\/tema$/)
  await navigation(page).getByRole('link', { name: 'Componentes' }).click()
  await expect(page).toHaveURL(/\/componentes$/)
  await navigation(page).getByRole('link', { name: 'Início' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: /monte o internet banking/i })).toBeVisible()

  await page.goto('/banco')
  await avatar.click()
  await page.getByRole('menuitem', { name: 'Tokens e marca', exact: true }).click()
  await expect(page).toHaveURL(/\/tema$/)
  await navigation(page).getByRole('link', { name: 'Início' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: /monte o internet banking/i })).toBeVisible()
})
