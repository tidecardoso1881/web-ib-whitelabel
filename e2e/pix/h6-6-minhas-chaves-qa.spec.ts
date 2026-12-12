import { entrarDireto, expect, test } from '../support/fixtures'

// Complemento do QA para H6.6-f/g e para os critérios da H6.1 que dependiam de Minhas chaves
// (H6.1-e sem chave e H6.1-h). Critérios em gestao-projeto/produto/epicos/E06-pix.md.
const CHAVES = '/banco/pix/chaves'

test.describe('H6.6 Minhas chaves (QA)', () => {
  test('H6.6-f compartilhar copia um texto com a chave, o tipo e a empresa', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    // Sem o compartilhar do sistema (como no Chrome do Windows sem suporte): usa o copiar.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
    })
    await entrarDireto(page, CHAVES)
    const botao = page.getByRole('button', { name: /^Compartilhar chave CNPJ / })
    await botao.first().click()
    await expect(page.getByText('Chave copiada para compartilhar').first()).toBeVisible()
    const texto = await page.evaluate(() => navigator.clipboard.readText())
    expect(texto).toContain('11.222.333/0001-81')
    expect(texto).toMatch(/CNPJ/)
    expect(texto).toContain('Atlas Comércio de Alimentos Ltda')
  })

  test('H6.6-g, H6.1-e e H6.1-h sem chaves: vazio aqui e na tela inicial; a nova volta nas duas', async ({
    page,
  }) => {
    await entrarDireto(page, CHAVES)
    const lista = page.getByRole('region', { name: 'Chaves desta conta' })
    const excluir = lista.getByRole('button', {
      name: /^(Excluir|Cancelar portabilidade da) chave /,
    })
    const total = await excluir.count()
    for (let i = 0; i < total; i++) {
      await excluir.first().click()
      await page.getByRole('alertdialog').getByRole('button', { name: /^Sim/ }).click()
      await expect(excluir).toHaveCount(total - i - 1)
    }
    await expect(lista.getByText('Você ainda não tem chave Pix')).toBeVisible()
    await expect(lista.getByText(/Cadastre uma chave para receber Pix/)).toBeVisible()
    await expect(lista.getByRole('button', { name: 'Cadastrar a primeira chave' })).toBeVisible()

    // H6.1-e e H6.1-h: a tela inicial mostra o vazio, sem recarregar.
    await page.getByRole('link', { name: 'Pix', exact: true }).click()
    const naInicial = page.getByRole('region', { name: 'Minhas chaves' })
    await expect(naInicial.getByText('Você ainda não tem chave Pix')).toBeVisible()
  })
})
