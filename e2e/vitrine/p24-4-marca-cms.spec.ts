import type { Page } from '@playwright/test'
import { entrarDireto, expect, test } from '../support/fixtures'

const png =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
const id = 'marca-teste-24'

function criarCms() {
  const marcas = new Map<string, unknown>()
  const metodos: string[] = []
  async function instalar(page: Page) {
    await page.route('**/api/cms/**', async (route) => {
      const pedido = route.request()
      const metodo = pedido.method()
      metodos.push(metodo)
      const caminho = new URL(pedido.url()).pathname
      const chave = metodo === 'POST' ? id : (caminho.split('/').at(-1) ?? '')
      if (metodo !== 'POST' && !marcas.has(chave)) return route.fulfill({ status: 404 })
      if (metodo !== 'GET') marcas.set(chave, pedido.postDataJSON().marca)
      const agora = new Date().toISOString()
      await route.fulfill({
        status: metodo === 'POST' ? 201 : 200,
        json: {
          id: chave,
          marca: marcas.get(chave),
          criadaEm: agora,
          atualizadaEm: agora,
        },
      })
    })
  }
  return { instalar, metodos }
}

async function montar(page: Page) {
  await page.goto('/montar')
  for (const nome of ['logo normal', 'logo negativo', 'logo símbolo', 'imagem do login']) {
    await page.getByLabel(`Enviar ${nome}`).setInputFiles({
      name: 'marca.png',
      mimeType: 'image/png',
      buffer: Buffer.from(png, 'base64'),
    })
  }
  await expect(page.getByRole('link', { name: 'Ver meu banco' })).toBeEnabled()
}

async function conferirLogin(page: Page) {
  await expect(page.getByRole('heading', { name: 'Acesse sua conta' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Logo do seu banco' })).toHaveAttribute(
    'src',
    `data:image/png;base64,${png}`,
  )
}

test('P24.4-a o link abre a mesma marca em outro navegador e mantém a marca na sessão', async ({
  page,
  browser,
  tema,
}) => {
  const cms = criarCms()
  await cms.instalar(page)
  await montar(page)
  await page.getByRole('link', { name: 'Ver meu banco' }).click()
  await expect(page).toHaveURL(`/entrar?marca=${id}`)
  await conferirLogin(page)
  const contexto = await browser.newContext({ colorScheme: tema })
  try {
    const outra = await contexto.newPage()
    await cms.instalar(outra)
    await outra.goto(page.url())
    await conferirLogin(outra)
    await outra.goto(new URL('/entrar', page.url()).href)
    await conferirLogin(outra)
    expect(cms.metodos).toEqual(['POST', 'GET', 'GET', 'GET'])
  } finally {
    await contexto.close()
  }
})

test('P24.4-b ao editar de novo, os dois links usam o mesmo ID e atualizam a marca', async ({
  page,
}) => {
  const cms = criarCms()
  await cms.instalar(page)
  await montar(page)
  await page.getByRole('link', { name: 'Ver meu banco' }).click()
  await conferirLogin(page)
  await entrarDireto(page, '/montar')
  await expect(page.getByRole('link', { name: 'Voltar ao meu banco' })).toHaveAttribute(
    'href',
    `/banco?marca=${id}`,
  )
  await expect(page.getByRole('link', { name: 'Ver o login' })).toHaveAttribute(
    'href',
    `/entrar?marca=${id}`,
  )
  await page.getByRole('button', { name: 'Imagem à direita' }).click()
  await page.getByRole('link', { name: 'Ver o login' }).click()
  await expect(page).toHaveURL(`/entrar?marca=${id}`)
  await conferirLogin(page)
  expect(cms.metodos).toEqual(['POST', 'GET', 'PUT', 'GET'])
})

test('P24.4-c mostra o carregamento e permite tentar de novo após falha', async ({ page }) => {
  const cms = criarCms()
  await cms.instalar(page)
  let liberar = () => {}
  const espera = new Promise<void>((resolve) => {
    liberar = resolve
  })
  await page.route(
    '**/api/cms/marcas',
    async (route) => {
      await espera
      await route.fulfill({ status: 503 })
    },
    { times: 1 },
  )
  await montar(page)
  await page.getByRole('link', { name: 'Ver meu banco' }).click()
  await expect(page.getByRole('link', { name: 'Salvando…' })).toBeDisabled()
  liberar()
  await expect(
    page.getByText('Não foi possível salvar sua marca. Tente de novo.').first(),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Ver meu banco' }).click()
  await conferirLogin(page)
})

test('P24.4-d ID inválido ou ausente no CMS abre a marca neutra com aviso', async ({ page }) => {
  const cms = criarCms()
  await cms.instalar(page)
  await montar(page)
  for (const chave of ['curto', 'inexistente']) {
    await page.goto(`/entrar?marca=${chave}`)
    await expect(page.getByText('Marca não encontrada')).toBeVisible()
    await expect(page.getByRole('img', { name: 'Logo do seu banco' })).toHaveText(
      'Logo do seu banco',
    )
  }
  expect(cms.metodos).toEqual(['GET'])
})
