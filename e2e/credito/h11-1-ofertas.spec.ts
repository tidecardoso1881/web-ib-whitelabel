import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const ofertas = [
  ['Capital de giro', '1,69% a.m.', '36 meses'],
  ['Antecipação de recebíveis', '1,29% a.m.', '6 meses'],
  ['Hot money', '1,99% a.m.', '3 meses'],
  ['Limite especial / cheque empresarial', '2,69% a.m.', '12 meses'],
]

test.describe('H11.1 Ofertas de crédito', () => {
  test('H11.1-a mostra quatro produtos com condições e abre uma simulação', async ({ page }) => {
    await entrarDireto(page, '/banco/credito')
    const lista = page.getByRole('region', { name: 'Ofertas pré-aprovadas' })
    for (const [produto, taxa, prazo] of ofertas) {
      const oferta = lista.getByRole('article', { name: produto, exact: true })
      await expect(oferta.getByText('Limite pré-aprovado')).toBeVisible()
      await expect(oferta.getByText(/R\$/)).toBeVisible()
      await expect(oferta.getByText('Taxa a partir de')).toBeVisible()
      await expect(oferta.getByText(taxa, { exact: true })).toBeVisible()
      await expect(oferta.getByText('Prazo máximo')).toBeVisible()
      await expect(oferta.getByText(prazo, { exact: true })).toBeVisible()
      await expect(oferta.getByRole('button', { name: 'Simular' })).toBeEnabled()
    }
    await semRolagemLateral(page)
    // O avatar do portal tem um achado conhecido de rótulo desde o E3.
    const avatar = await page
      .getByRole('button', { name: 'Menu de Marina Duarte' })
      .getAttribute('id')
    expect(
      (await violacoesDeAcessibilidade(page)).filter(
        (v) => !(v.startsWith('label-content-name-mismatch:') && v.endsWith(` -> #${avatar}`)),
      ),
    ).toEqual([])
    await lista
      .getByRole('article', { name: 'Hot money' })
      .getByRole('button', { name: 'Simular' })
      .click()
    await expect(page).toHaveURL(/\/credito\/simulacao\/hot-money$/)
    await expect(page.getByRole('combobox', { name: 'Produto' })).toHaveText('Hot money')
  })

  test('H11.1-b resume os limites e os contratos e respeita Ocultar valores', async ({ page }) => {
    await entrarDireto(page, '/banco/credito')
    const resumo = page.getByRole('region', { name: 'Resumo de crédito' })
    await expect(resumo.getByText('Limite total disponível')).toBeVisible()
    await expect(resumo.getByText('Em uso', { exact: true })).toBeVisible()
    await expect(resumo.getByText('Contratos ativos', { exact: true })).toBeVisible()
    await expect(resumo.getByText(/R\$/)).toHaveCount(2)
    await expect(resumo.getByText('2', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(resumo.getByLabel('Valor oculto')).toHaveCount(3)
    await expect(resumo.getByText('2', { exact: true })).toHaveCount(0)
    const lista = page.getByRole('region', { name: 'Ofertas pré-aprovadas' })
    await expect(lista.getByLabel('Valor oculto')).toHaveCount(8)
    await expect(lista.getByText(/% a\.m\./)).toHaveCount(0)
    await page.getByRole('button', { name: 'Mostrar valores' }).click()
    await expect(resumo.getByText('2', { exact: true })).toBeVisible()
  })
})
