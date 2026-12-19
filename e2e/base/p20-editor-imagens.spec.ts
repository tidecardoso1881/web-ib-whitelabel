import type { Page } from '@playwright/test'
import { expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

// P20 Monte seu banco: sem o logo normal, o logo negativo e o símbolo importados, o botão de seguir
// não navega, avisa o que falta e leva ao grupo "Importar logo". Só vale no editor; /tema não muda.
const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

async function importar(page: Page, imagem: 'normal' | 'negativo' | 'símbolo' | 'login') {
  const rotulo = imagem === 'login' ? 'Enviar imagem do login' : `Enviar logo ${imagem}`
  await page.getByLabel(rotulo).setInputFiles({
    name: `${imagem}.png`,
    mimeType: 'image/png',
    buffer: Buffer.from(PNG, 'base64'),
  })
}

async function importarTodas(page: Page) {
  for (const imagem of ['normal', 'negativo', 'símbolo', 'login'] as const) {
    await importar(page, imagem)
  }
}

const seguir = (page: Page) => page.getByRole('link', { name: 'Ver meu banco' })

test.describe('P20 Monte seu banco: imagens obrigatórias', () => {
  test('P20-a sem as quatro imagens o botão não navega, avisa o que falta e leva ao grupo Importar logo', async ({
    page,
  }) => {
    await page.goto('/montar')
    await expect(page.getByRole('heading', { level: 1, name: 'Monte seu banco' })).toBeVisible()
    await expect(seguir(page)).toBeVisible()
    await expect(seguir(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(page.getByText('Faltam 4 imagens')).toBeVisible()
    await seguir(page).click({ force: true })
    await expect(page).toHaveURL(/\/montar$/)
    await expect(
      page
        .getByText('Para seguir, importe: logo normal, logo negativo, símbolo e imagem do login')
        .first(),
    ).toBeVisible()
    await expect(page.getByLabel('Enviar logo normal')).toBeFocused()
    await expect(page.getByRole('group', { name: 'Importar logo' })).toBeInViewport()

    // Pelo teclado: o botão é focável e o Enter também não navega.
    await seguir(page).focus()
    await expect(seguir(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/montar$/)
  })

  test('P20-a o aviso lista só o que ainda falta', async ({ page }) => {
    await page.goto('/montar')
    await importar(page, 'normal')
    await importar(page, 'símbolo')
    await expect(page.getByText('Faltam 2 imagens')).toBeVisible()
    await seguir(page).click({ force: true })
    await expect(
      page.getByText('Para seguir, importe: logo negativo e imagem do login').first(),
    ).toBeVisible()
    await expect(page).toHaveURL(/\/montar$/)
  })

  test('P20b-a só faltando a imagem do login, o aviso a cita e o foco vai para Importar imagem', async ({
    page,
  }) => {
    await page.goto('/montar')
    await importar(page, 'normal')
    await importar(page, 'negativo')
    await importar(page, 'símbolo')
    await expect(page.getByText('Falta 1 imagem')).toBeVisible()
    await expect(page.getByText(/obrigatória/).first()).toBeVisible()
    await seguir(page).click({ force: true })
    await expect(page.getByText('Para seguir, importe: imagem do login').first()).toBeVisible()
    await expect(page.getByLabel('Enviar imagem do login')).toBeFocused()
    await expect(page.getByRole('group', { name: 'Importar imagem' })).toBeInViewport()
    await expect(page).toHaveURL(/\/montar$/)
  })

  test('P20-b com as quatro imagens o botão volta ao normal e segue para o login', async ({
    page,
  }) => {
    const id = 'marca-imagens-p20'
    const agora = new Date().toISOString()
    let marca: unknown
    await page.route('**/api/cms/marcas', async (route) => {
      expect(route.request().method()).toBe('POST')
      marca = route.request().postDataJSON().marca
      await route.fulfill({
        status: 201,
        json: { id, marca, criadaEm: agora, atualizadaEm: agora },
      })
    })
    await page.route(`**/api/cms/marcas/${id}`, async (route) => {
      await route.fulfill({ json: { id, marca, criadaEm: agora, atualizadaEm: agora } })
    })
    await page.goto('/montar')
    await importarTodas(page)
    await expect(seguir(page)).not.toHaveAttribute('aria-disabled', 'true')
    await expect(page.getByText(/Falta/)).toHaveCount(0)
    await seguir(page).click()
    await expect(page).toHaveURL(`/entrar?marca=${id}`)
    await expect(page.getByRole('heading', { name: 'Acesse sua conta' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Logo do seu banco' })).toHaveAttribute(
      'src',
      'data:image/png;base64,' + PNG,
    )
  })

  test('P20-c "Remover os logos" volta a bloquear', async ({ page }) => {
    await page.goto('/montar')
    await importarTodas(page)
    await expect(seguir(page)).not.toHaveAttribute('aria-disabled', 'true')
    await page.getByRole('button', { name: 'Remover os logos' }).click()
    await expect(seguir(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(page.getByText('Faltam 3 imagens')).toBeVisible()
  })

  test('P20-c o /tema não muda: abre normalmente, sem botão de seguir nem aviso de imagens', async ({
    page,
  }) => {
    await page.goto('/tema')
    await expect(page.getByRole('heading', { level: 1, name: 'Tokens e marca' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ver meu banco' })).toHaveCount(0)
    await expect(page.getByText(/Faltam? \d+ imagens?/)).toHaveCount(0)
  })

  test('P20-c acessar /entrar direto pela URL não é bloqueado', async ({ page }) => {
    await page.goto('/entrar')
    await expect(page).toHaveURL(/\/entrar$/)
  })

  test('P20-d o editor, com o aviso de bloqueio, não tem violações de acessibilidade', async ({
    page,
  }) => {
    await page.goto('/montar')
    await seguir(page).click({ force: true })
    await expect(
      page
        .getByText('Para seguir, importe: logo normal, logo negativo, símbolo e imagem do login')
        .first(),
    ).toBeVisible()
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
  })
})
