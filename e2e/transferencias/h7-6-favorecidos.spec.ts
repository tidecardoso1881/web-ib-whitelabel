import { createRequire } from 'node:module'
import type { Locator, Page } from '@playwright/test'
import type axeCore from 'axe-core'
import { entrarDireto, expect, semRolagemLateral, test } from '../support/fixtures'

const rota = '/banco/transferencias/favorecidos'
const nomeNovo = 'Estúdio Jardim de Vidro'
const nomeEditado = 'Estúdio Jardim das Nuvens'
const favorecidoDemo = 'Livraria Serra de Vidro'
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

function auditar(escopo: Locator) {
  return escopo.evaluate(async (elemento) => {
    const { axe } = window as typeof window & { axe?: typeof axeCore }
    if (!axe) throw new Error('Auditor de acessibilidade indisponível.')
    const { violations } = await axe.run(elemento, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    })
    return violations.map(({ id, nodes }) => ({ id, alvos: nodes.map(({ target }) => target) }))
  })
}

function linha(page: Page, nome: string) {
  return page.getByRole('table', { name: 'Favorecidos' }).getByRole('row').filter({ hasText: nome })
}

async function cadastrar(page: Page, banco: string) {
  await page.getByRole('button', { name: 'Novo favorecido' }).click()
  const editor = page.getByRole('dialog', { name: 'Novo favorecido' })
  await editor.getByRole('combobox', { name: 'Banco', exact: true }).click()
  await page.getByRole('option', { name: banco }).click()
  await editor.getByRole('combobox', { name: 'Tipo de conta' }).click()
  await page.getByRole('option', { name: 'Conta corrente' }).click()
  await editor.getByRole('textbox', { name: 'Agência' }).fill('0001')
  await editor.getByRole('textbox', { name: 'Conta com dígito' }).fill('87542-0')
  await editor.getByRole('textbox', { name: 'Nome ou razão social' }).fill(nomeNovo)
  await editor.getByRole('textbox', { name: 'CPF ou CNPJ' }).fill('31.483.839/0001-51')
  await editor.getByRole('button', { name: 'Salvar favorecido' }).click()
  await expect(editor).toBeHidden()
  await expect(linha(page, nomeNovo)).toBeVisible()
}

test.describe('H7.6 Favorecidos', () => {
  test.beforeEach(async ({ page }) => {
    await entrarDireto(page, rota)
  })

  test('H7.6-a lista os dados e pesquisa por nome e documento', async ({ page }) => {
    const tabela = page.getByRole('table', { name: 'Favorecidos' })
    await expect(tabela).toBeVisible()
    for (const nome of ['Nome', 'Documento', 'Banco', 'Agência / conta', 'Ações']) {
      await expect(tabela.getByRole('columnheader', { name: nome, exact: true })).toBeVisible()
    }

    const busca = page.getByRole('searchbox', { name: 'Buscar favorecidos' })
    await busca.fill('atelie vale')
    await expect(tabela.getByRole('row')).toHaveCount(2)
    await expect(linha(page, 'Ateliê Vale Claro')).toBeVisible()

    await busca.fill('31483839000151')
    await expect(tabela.getByRole('row')).toHaveCount(2)
    await expect(linha(page, favorecidoDemo)).toContainText('31.483.839/0001-51')
    await expect(linha(page, favorecidoDemo)).toContainText('001 - Banco Aurora')
    await expect(linha(page, favorecidoDemo)).toContainText('0001 / 20415-0')
    await expect(
      linha(page, favorecidoDemo).getByRole('button', {
        name: `Transferir para ${favorecidoDemo}`,
      }),
    ).toBeVisible()

    await busca.fill('Estação das Montanhas Douradas')
    await expect(page.getByText('Nenhum favorecido encontrado')).toBeVisible()
  })

  test('H7.6-b cadastra, edita e pede confirmação para excluir', async ({ page }) => {
    await cadastrar(page, '001 - Banco Aurora')
    await linha(page, nomeNovo)
      .getByRole('button', { name: `Editar ${nomeNovo}` })
      .click()
    const editor = page.getByRole('dialog', { name: 'Editar favorecido' })
    const nome = editor.getByRole('textbox', { name: 'Nome ou razão social' })
    await expect(nome).toHaveValue(nomeNovo)
    await nome.fill(nomeEditado)
    await editor.getByRole('button', { name: 'Salvar favorecido' }).click()
    await expect(linha(page, nomeEditado)).toBeVisible()

    const excluir = linha(page, nomeEditado).getByRole('button', { name: `Excluir ${nomeEditado}` })
    await excluir.click()
    const dialogo = page.getByRole('alertdialog', { name: 'Excluir favorecido?' })
    await expect(dialogo).toContainText(nomeEditado)
    await dialogo.getByRole('button', { name: 'Não, voltar' }).click()
    await expect(excluir).toBeFocused()

    await excluir.click()
    await dialogo.getByRole('button', { name: 'Sim, excluir' }).click()
    await expect(linha(page, nomeEditado)).toHaveCount(0)
    await expect(page.getByText('Favorecido excluído')).toBeVisible()
  })

  test('H7.6-c abre TED ou TEF com os dados do favorecido preenchidos', async ({ page }) => {
    await linha(page, favorecidoDemo)
      .getByRole('button', { name: `Transferir para ${favorecidoDemo}` })
      .click()
    await expect(page).toHaveURL(/\/ted\?favorecido=/)
    await expect(page.getByRole('textbox', { name: 'Nome ou razão social' })).toHaveValue(
      favorecidoDemo,
    )
    await expect(page.getByRole('textbox', { name: 'Conta com dígito' })).toHaveValue('20415-0')

    await page.goto(rota)
    await cadastrar(page, '999 - Banco da demonstração')
    await linha(page, nomeNovo)
      .getByRole('button', { name: `Transferir para ${nomeNovo}` })
      .click()
    await expect(page).toHaveURL(/\/tef\?favorecido=/)
    await expect(page.getByRole('textbox', { name: 'Agência' })).toHaveValue('0001')
    await expect(page.getByRole('textbox', { name: 'Conta com dígito' })).toHaveValue('87542-0')
    await expect(page.getByText(nomeNovo, { exact: true })).toBeVisible()
  })

  test('H7.6 lista e cadastro acessíveis e sem rolagem lateral', async ({ page }) => {
    await expect(page.getByRole('table', { name: 'Favorecidos' })).toBeVisible()
    await semRolagemLateral(page)
    await page.addScriptTag({ path: axePath })
    // O avatar da moldura tem uma falha de nome já registrada na regressão de E3.
    expect(await auditar(page.getByRole('main'))).toEqual([])

    await page.getByRole('button', { name: 'Novo favorecido' }).click()
    const editor = page.getByRole('dialog', { name: 'Novo favorecido' })
    await editor.getByRole('button', { name: 'Salvar favorecido' }).click()
    await expect(editor.getByRole('combobox', { name: 'Banco', exact: true })).toBeFocused()
    await expect(editor.getByText('Selecione o banco.')).toBeVisible()
    await semRolagemLateral(page)
    expect(await auditar(editor)).toEqual([])
  })
})
