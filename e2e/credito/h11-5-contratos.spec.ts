import type { Page } from '@playwright/test'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

async function verificarAcessibilidade(page: Page) {
  // O achado no avatar da Topbar está registrado na regressão E03 (WCAG 2.5.3).
  const avatar = await page
    .getByRole('button', { name: 'Menu de Marina Duarte' })
    .getAttribute('id')
  const violacoes = await violacoesDeAcessibilidade(page)
  expect(
    violacoes.filter(
      (v) => !(v.startsWith('label-content-name-mismatch:') && v.endsWith(` -> #${avatar}`)),
    ),
  ).toEqual([])
}

test.describe('H11.5 Contratos ativos e liquidados', () => {
  test('H11.5-a lista os contratos e simula a antecipação das parcelas em aberto', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/credito/contratos')
    const ativos = page.getByRole('table', { name: 'Contratos ativos' })
    const capital = ativos.getByRole('row', { name: /Capital de giro/ })
    await expect(ativos.getByRole('row')).toHaveCount(3)
    await expect(capital.getByRole('cell', { name: '4 de 12' })).toBeVisible()
    await expect(ativos.getByRole('columnheader', { name: 'Saldo devedor' })).toBeVisible()
    await expect(ativos.getByRole('columnheader', { name: 'Próxima parcela' })).toBeVisible()
    await expect(capital.locator('time')).toHaveText(/\d{2}\/\d{2}\/\d{4}/)
    await semRolagemLateral(page)
    await verificarAcessibilidade(page)

    await capital.getByRole('link', { name: 'Ver contrato de Capital de giro' }).click()
    await expect(page.getByRole('heading', { name: 'Capital de giro' })).toBeVisible()
    const resumo = page.getByRole('region', { name: 'Resumo do contrato' })
    await expect(resumo.getByText('Ativo', { exact: true })).toBeVisible()
    const parcelas = page.getByRole('table', { name: 'Parcelas do contrato' })
    await expect(parcelas.getByRole('cell', { name: 'Paga', exact: true })).toHaveCount(4)
    await expect(parcelas.getByRole('cell', { name: 'A vencer', exact: true })).toHaveCount(8)
    await verificarAcessibilidade(page)

    const antecipar = page.getByRole('button', { name: 'Antecipar parcelas' })
    await antecipar.click()
    const simulacao = page.getByRole('dialog', { name: 'Antecipar parcelas' })
    await expect(simulacao.getByText('Desconto estimado', { exact: true })).toBeVisible()
    const valores = await simulacao.locator('dd').allTextContents()
    const [total, desconto, comDesconto] = valores.map((texto) => {
      return Number(texto.replace(/[^\d]/g, ''))
    })
    expect(desconto).toBeGreaterThan(0)
    expect(comDesconto).toBe(total - desconto)
    // Quitar hoje (parcelas descontadas pelo vencimento) não custa mais que o saldo devedor.
    await simulacao.getByRole('button', { name: 'Voltar ao contrato' }).click()
    const saldoTexto = await resumo
      .locator('div', { has: page.getByText('Saldo devedor', { exact: true }) })
      .locator('dd')
      .first()
      .textContent()
    expect(comDesconto).toBeLessThanOrEqual(Number((saldoTexto ?? '').replace(/[^\d]/g, '')))
    await antecipar.click()
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(antecipar).toBeFocused()
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await antecipar.click()
    await expect(simulacao.getByLabel('Valor oculto')).toHaveCount(3)
    await simulacao.getByRole('button', { name: 'Voltar ao contrato' }).click()
    await expect(parcelas.getByRole('cell', { name: 'A vencer', exact: true })).toHaveCount(8)

    await page.getByRole('link', { name: 'Contratos', exact: true }).click()
    await page.getByRole('tab', { name: 'Liquidados' }).click()
    const liquidados = page.getByRole('table', { name: 'Contratos liquidados' })
    await expect(liquidados.getByRole('row')).toHaveCount(2)
    await expect(liquidados.getByRole('cell', { name: '3 de 3' })).toBeVisible()
    await liquidados.getByRole('link', { name: 'Ver contrato de Hot money' }).click()
    await expect(resumo.getByText('Liquidado', { exact: true })).toBeVisible()
    await expect(antecipar).toHaveCount(0)
    await semRolagemLateral(page)
  })
})
