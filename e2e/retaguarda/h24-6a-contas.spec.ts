import { mkdir, rmdir } from 'node:fs/promises'
import { join } from 'node:path'
import { test, expect, semRolagemLateral, violacoesDeAcessibilidade } from '../support/fixtures'

test('P24-6a lista contas, confirma crédito, recusa débito sem saldo e restaura os dados', async ({
  page,
  tema,
}, info) => {
  // Os quatro projetos compartilham a mesma semente no core. Serializa só este fluxo.
  test.setTimeout(90000)
  const trava = join(info.project.outputDir, 'retaguarda-em-uso')
  await mkdir(info.project.outputDir, { recursive: true })
  await expect(async () => {
    await mkdir(trava)
  }).toPass({ intervals: [250], timeout: 60000 })
  try {
    await page.goto('/retaguarda')
    await expect(page.locator('html')).toHaveAttribute('data-theme', tema)
    const botao = (name: string) => page.getByRole('button', { name, exact: true })
    const tabela = page.getByRole('table')
    const conta = tabela.getByRole('row').filter({ hasText: 'Ateliê Verde' })
    await expect(tabela.getByRole('row')).toHaveCount(4)
    await expect(conta).toContainText('34567-8')
    await semRolagemLateral(page)
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
    await botao('Restaurar dados de exemplo').click()
    await botao('Restaurar dados').click()
    await expect(conta).toContainText('18.204,60')
    await page.getByRole('combobox').click()
    await page.getByRole('option', { name: /Ateliê Verde/ }).click()
    await page.getByLabel('Valor', { exact: true }).fill('10,05')
    await page.getByLabel('Motivo').fill('   ')
    await botao('Revisar ajuste').click()
    await expect(page.getByText('Informe o motivo.')).toBeVisible()
    await page.getByLabel('Motivo').fill('Correção de lançamento')
    await botao('Revisar ajuste').click()
    await expect(page.getByRole('alertdialog')).toContainText('Ateliê Verde')
    await botao('Cancelar').click()
    await expect(conta).toContainText('18.204,60')
    await botao('Revisar ajuste').click()
    await botao('Confirmar ajuste').click()
    await expect(page.getByText('Saldo ajustado com sucesso.', { exact: true })).toBeVisible()
    await expect(conta).toContainText('18.214,65')
    await page.reload()
    await expect(conta).toContainText('18.214,65')
    await page.getByRole('radio', { name: 'Débito' }).click()
    await page.getByLabel('Valor', { exact: true }).fill('5000000')
    await page.getByLabel('Motivo').fill('Revisão de saldo')
    await botao('Revisar ajuste').click()
    await botao('Confirmar ajuste').click()
    await expect(page.getByRole('alert')).toContainText('Saldo insuficiente')
    await botao('Restaurar dados de exemplo').click()
    await botao('Restaurar dados').click()
    await expect(conta).toContainText('18.204,60')
  } finally {
    await rmdir(trava)
  }
})
