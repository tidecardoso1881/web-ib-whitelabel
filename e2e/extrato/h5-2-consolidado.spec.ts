import { entrarDireto, expect, semRolagemLateral, test } from '../support/fixtures'

test.describe('H5.2 Consolidado diário e mensal', () => {
  test('H5.2-a alterna lista e consolidação, soma por dia ou mês e mostra o gráfico do saldo', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2026-12-12T15:00:00Z'))
    await entrarDireto(page, '/banco/extrato')

    const lista = page.getByRole('table', { name: 'Movimentações de 12/12/2026' })
    await expect(lista).toBeVisible()
    await page.getByText('Consolidado', { exact: true }).click()

    const diario = page.getByRole('table', { name: 'Consolidado diário' })
    for (const nome of ['Período', 'Entradas', 'Saídas', 'Saldo final']) {
      await expect(diario.getByRole('columnheader', { name: nome })).toBeVisible()
    }
    const linhaHoje = diario.getByRole('row', { name: /12\/12\/2026/ })
    for (const valor of [/R\$\s*10\.450,00/, /R\$\s*18\.200,00/, /R\$\s*248\.930,15/]) {
      await expect(linhaHoje.getByRole('cell', { name: valor })).toBeVisible()
    }
    const grafico = page.getByRole('img', { name: 'Evolução do saldo' })
    await expect(grafico).toBeVisible()

    await page.getByRole('radio', { name: 'Por mês' }).click()
    const mensal = page.getByRole('table', { name: 'Consolidado mensal' })
    await expect(mensal.getByRole('row', { name: /dezembro de 2026/ })).toBeVisible()
    await expect(mensal.getByRole('row', { name: /novembro de 2026/ })).toBeVisible()
    await semRolagemLateral(page)

    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(grafico).toHaveCount(0)
    await expect(mensal.getByText(/R\$\s*\d/)).toHaveCount(0)
    await page.getByText('Lista', { exact: true }).click()
    await expect(lista).toBeVisible()
  })
})
