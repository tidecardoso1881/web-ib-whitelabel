import type { Page } from '@playwright/test'
import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const CHAVES = '/banco/pix/chaves'
const CNPJ_ATLAS = '11.222.333/0001-81'

/** Achado aberto do QA (avatar "MD" com nome "Menu de Marina Duarte", WCAG 2.5.3). */
const IGNORAR_A11Y = ['label-content-name-mismatch']

const lista = (page: Page) => page.getByRole('region', { name: 'Chaves desta conta' })

/** Senha eletrônica (6 toques no teclado virtual) e token, como na demonstração. */
async function autorizar(page: Page, token = '123456') {
  const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await senha.getByRole('button', { name: 'Confirmar' }).click()
  return digitarToken(page, token)
}

async function cadastrarEmail(page: Page, email: string) {
  await page.getByRole('button', { name: 'Cadastrar chave' }).click()
  const modal = page.getByRole('dialog', { name: 'Cadastrar chave Pix' })
  await modal.getByLabel('Endereço de e-mail').fill(email)
  await modal.getByRole('button', { name: 'Continuar' }).click()
  return modal
}

test.describe('H6.6 Minhas chaves', () => {
  test.beforeEach(async ({ page }) => {
    await entrarDireto(page, CHAVES)
    await expect(page.getByRole('heading', { level: 1, name: 'Minhas chaves' })).toBeVisible()
  })

  test('H6.6-a lista as chaves com tipo, valor, data, copiar e quantas ainda cabem', async ({
    page,
  }) => {
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText('Pix')
    const itens = lista(page).getByRole('listitem')
    await expect(itens).toHaveCount(3)
    await expect(itens.first()).toContainText('CNPJ')
    await expect(itens.first()).toContainText(CNPJ_ATLAS)
    await expect(itens.first()).toContainText(/Cadastrada em \d{2}\/\d{2}\/\d{4}/)
    await expect(
      page.getByRole('button', { name: `Copiar chave CNPJ ${CNPJ_ATLAS}` }),
    ).toBeVisible()
    await expect(page.getByText('3 de 20 chaves cadastradas')).toBeVisible()
    await expect(page.getByText(/ainda pode cadastrar 17 chaves/)).toBeVisible()
    await semRolagemLateral(page)
  })

  test('H6.6-b cadastrar e-mail com senha e token mostra a chave aqui e na tela inicial', async ({
    page,
  }) => {
    await cadastrarEmail(page, 'Vendas@Atlas.exemplo.com.br')
    await autorizar(page)
    await expect(
      lista(page).getByText('vendas@atlas.exemplo.com.br', { exact: true }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Pix', exact: true }).click()
    await expect(
      page
        .getByRole('region', { name: 'Minhas chaves' })
        .getByText('vendas@atlas.exemplo.com.br', { exact: true }),
    ).toBeVisible()
  })

  test('H6.6-b recusa chave inválida, repetida e CNPJ que já existe, com o motivo', async ({
    page,
  }) => {
    const modal = await cadastrarEmail(page, 'sem-arroba')
    await expect(modal.getByText(/E-mail inválido/)).toBeVisible()
    await modal.getByLabel('Endereço de e-mail').fill('pix@atlas.exemplo.com.br')
    await modal.getByRole('button', { name: 'Continuar' }).click()
    await expect(modal.getByText('Esta chave já está cadastrada nesta conta.')).toBeVisible()
    await modal.getByRole('radio', { name: 'CNPJ' }).click()
    await modal.getByRole('button', { name: 'Continuar' }).click()
    await expect(modal.getByRole('alert')).toHaveText('Esta chave já está cadastrada nesta conta.')
    await expect(page.getByRole('dialog', { name: 'Senha eletrônica' })).toBeHidden()
  })

  test('H6.6-c excluir pede confirmação e a chave sai da lista e da tela inicial', async ({
    page,
  }) => {
    const celular = '(11) 90000-0000'
    await page.getByRole('button', { name: `Excluir chave Celular ${celular}` }).click()
    const confirma = page.getByRole('alertdialog', {
      name: 'Tem certeza que deseja excluir esta chave Pix?',
    })
    await expect(confirma).toBeVisible()
    await confirma.getByRole('button', { name: 'Sim, excluir' }).click()
    await expect(lista(page).getByText(celular, { exact: true })).toBeHidden()
    await page.getByRole('link', { name: 'Pix', exact: true }).click()
    await expect(page.getByRole('region', { name: 'Minhas chaves' })).not.toContainText(celular)
  })

  test('H6.6-d portabilidade aparece "Portabilidade em andamento", sem copiar', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Trazer de outro banco' }).click()
    const modal = page.getByRole('dialog', { name: 'Trazer chave de outro banco' })
    await modal.getByLabel('Endereço de e-mail').fill('cobranca@atlas.exemplo.com.br')
    await modal.getByRole('button', { name: 'Continuar' }).click()
    await autorizar(page)
    const item = lista(page).getByRole('listitem').filter({ hasText: 'cobranca@atlas' })
    await expect(item.getByText('Portabilidade em andamento')).toBeVisible()
    await expect(item.getByText(/Ainda não pode ser usada para cobrar/)).toBeVisible()
    await expect(item.getByRole('button', { name: /^Copiar/ })).toHaveCount(0)
  })

  test('H6.6-e no limite de 20 chaves o cadastro fica indisponível com a explicação', async ({
    page,
  }) => {
    // Uma chave pela tela (3 → 4); as outras 16 entram direto nos dados da demonstração,
    // para o teste caber no tempo do CI (17 cadastros pela tela levam mais de 30 s no tablet).
    await page.getByRole('button', { name: 'Cadastrar chave' }).click()
    const modal = page.getByRole('dialog', { name: 'Cadastrar chave Pix' })
    await modal.getByRole('radio', { name: 'Aleatória' }).click()
    await modal.getByRole('button', { name: 'Continuar' }).click()
    await expect(await autorizar(page)).toBeHidden()
    await expect(page.getByText('4 de 20 chaves cadastradas', { exact: false })).toBeVisible()
    await page.evaluate(() => {
      const chave = 'ib:pix:atlas'
      const salvo = JSON.parse(localStorage.getItem(chave) ?? 'null')
      for (let i = 0; i < 16; i++)
        salvo.data.chaves.push({
          id: `e2e-${i}`,
          tipo: 'aleatoria',
          valor: crypto.randomUUID(),
          criadaEm: new Date().toISOString(),
          status: 'ativa',
        })
      localStorage.setItem(chave, JSON.stringify(salvo))
    })
    await page.reload()
    await expect(lista(page).getByRole('listitem')).toHaveCount(20)
    const cadastrar = page.getByRole('button', { name: 'Cadastrar chave' })
    await expect(cadastrar).toBeDisabled()
    await expect(page.getByText(/Você chegou ao limite de 20 chaves desta conta/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Trazer de outro banco' })).toBeDisabled()
  })

  test('H6.6-f compartilhar copia o texto pronto com a chave, o tipo e a empresa', async ({
    page,
    context,
  }) => {
    test.skip(
      context.browser()?.browserType().name() !== 'chromium',
      'permissão de área de transferência só no Chromium',
    )
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    // Sem o compartilhar do sistema, a tela copia o texto pronto (o caminho do computador).
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }),
    )
    await page.reload()
    await page.getByRole('button', { name: `Compartilhar chave CNPJ ${CNPJ_ATLAS}` }).click()
    // O aviso também vai para a região anunciada ao leitor de tela: pega o primeiro.
    await expect(page.getByText('Chave copiada para compartilhar').first()).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `Chave Pix de Atlas Comércio de Alimentos Ltda (CNPJ): ${CNPJ_ATLAS}`,
    )
  })

  test('H6.6-g sem nenhuma chave mostra o vazio e o botão para cadastrar a primeira', async ({
    page,
  }) => {
    const itens = lista(page).getByRole('listitem')
    while ((await itens.count()) > 0) {
      const antes = await itens.count()
      await itens
        .first()
        .getByRole('button', { name: /^Excluir/ })
        .click()
      await page.getByRole('button', { name: 'Sim, excluir' }).click()
      await expect(itens).toHaveCount(antes - 1)
    }
    await expect(page.getByText('Você ainda não tem chave Pix')).toBeVisible()
    await expect(page.getByText(/Cadastre uma chave para receber Pix/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cadastrar a primeira chave' })).toBeVisible()
  })

  test('H6.6 tela e janela de cadastro sem violações de acessibilidade', async ({ page }) => {
    expect(await violacoesDeAcessibilidade(page, IGNORAR_A11Y)).toEqual([])
    await page.getByRole('button', { name: 'Cadastrar chave' }).click()
    await expect(page.getByRole('dialog', { name: 'Cadastrar chave Pix' })).toBeVisible()
    expect(await violacoesDeAcessibilidade(page, IGNORAR_A11Y)).toEqual([])
  })
})
