import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

test.describe('H11.2 Simulação de crédito', () => {
  test.beforeEach(async ({ page }) => {
    await entrarDireto(page, '/banco/credito/simulacao/capital-de-giro')
  })

  test('H11.2-a recalcula as condições ao editar valor, prazo e carência', async ({ page }) => {
    const campo = page.getByRole('textbox', { name: 'Valor do crédito' })
    await campo.fill('12000')
    const resumo = page.getByRole('region', { name: 'Resultado da simulação' })
    await expect(resumo.getByText('Parcela', { exact: true })).toBeVisible()
    const parcela = resumo.getByText('Parcela', { exact: true }).locator('..').locator('dd')
    const valorInicial = await parcela.innerText()
    await page.getByRole('combobox', { name: 'Prazo' }).click()
    await page.getByRole('option', { name: '12 meses', exact: true }).click()
    await expect(parcela).not.toHaveText(valorInicial)
    const antesDaCarencia = await parcela.innerText()
    await page.getByRole('combobox', { name: 'Carência' }).click()
    await expect(page.getByRole('option', { name: '30 dias' })).toBeVisible()
    await page.getByRole('option', { name: '60 dias' }).click()
    await expect(parcela).not.toHaveText(antesDaCarencia)
    await expect(resumo.getByText('Total a pagar', { exact: true })).toBeVisible()
    await expect(resumo.getByText('1,69% a.m.', { exact: true })).toBeVisible()
    await expect(resumo.getByText(/% a\.a\./)).toHaveCount(2)
    await expect(resumo.getByText('CET anual', { exact: true })).toBeVisible()
    await expect(resumo.getByText('IOF', { exact: true })).toBeVisible()
    await expect(resumo.getByText(/45,60/)).toBeVisible()
    await expect(resumo.getByText('Primeiro vencimento')).toBeVisible()
    await expect(resumo.getByText(/^\d{2}\/\d{2}\/\d{4}$/)).toBeVisible()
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
  })

  test('H11.2-b valida os limites do valor e abre a tabela de amortização', async ({ page }) => {
    const campo = page.getByRole('textbox', { name: 'Valor do crédito' })
    await campo.fill('10')
    await expect(campo).toHaveAccessibleDescription('Valor abaixo do mínimo.')
    await expect(campo).toHaveAttribute('aria-invalid', 'true')
    await campo.fill('999999')
    await expect(campo).toHaveAccessibleDescription('Valor acima do limite disponível.')
    await campo.fill('12.000,00')
    await expect(campo).not.toHaveAttribute('aria-invalid', 'true')
    const abrir = page.getByRole('button', { name: 'Ver tabela de parcelas' })
    await abrir.click()
    const dialogo = page.getByRole('dialog', { name: 'Tabela de parcelas' })
    const tabela = dialogo.getByRole('table', { name: 'Tabela de amortização' })
    await expect(tabela.getByRole('columnheader', { name: 'Amortização' })).toBeVisible()
    await expect(tabela.getByRole('columnheader', { name: 'Saldo devedor' })).toBeVisible()
    await expect(tabela.getByRole('row')).toHaveCount(7)
    await expect(
      tabela
        .getByRole('row')
        .last()
        .getByRole('cell', { name: /R\$\s*0,00/ }),
    ).toBeVisible()
    await semRolagemLateral(page)
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(dialogo).toHaveCount(0)
    await expect(abrir).toBeFocused()
  })

  test('H11.2-c compara até três simulações e permite substituir uma delas', async ({ page }) => {
    const campo = page.getByRole('textbox', { name: 'Valor do crédito' })
    const comparar = page.getByRole('button', { name: 'Comparar', exact: true })
    const comparacao = page.getByRole('region', { name: 'Comparação de simulações' })
    for (const [indice, valor] of ['1000', '2000', '3000'].entries()) {
      await campo.fill(valor)
      await comparar.click()
      await expect(comparacao.getByRole('article')).toHaveCount(indice + 1)
    }
    await expect(comparacao.getByText('3 de 3 simulações')).toBeVisible()
    await expect(comparar).toBeDisabled()
    await semRolagemLateral(page)
    await comparacao.getByRole('button', { name: 'Remover simulação 2' }).click()
    await expect(comparacao.getByRole('article')).toHaveCount(2)
    await campo.fill('4000')
    await comparar.click()
    await expect(comparacao.getByRole('article')).toHaveCount(3)
    await expect(
      comparacao
        .getByRole('article')
        .last()
        .getByText(/4\.000,00/),
    ).toBeVisible()
  })
})
