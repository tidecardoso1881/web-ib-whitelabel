import { mkdir, rmdir } from 'node:fs/promises'
import { join } from 'node:path'
import { test, expect, semRolagemLateral, violacoesDeAcessibilidade } from '../support/fixtures'

test('P24-6b compensa o boleto confirmado e atualiza o saldo da conta', async ({
  page,
  tema,
  dispositivo,
}, info) => {
  test.setTimeout(90000)
  const trava = join(info.project.outputDir, 'retaguarda-em-uso')
  await mkdir(info.project.outputDir, { recursive: true })
  await expect(async () => {
    await mkdir(trava)
  }).toPass({ intervals: [250], timeout: 60000 })
  const prints = process.env.PW_RETAGUARDA_PRINTS
  async function capturar(etapa: string) {
    if (prints)
      await page.screenshot({
        path: join(prints, info.project.name + '-' + etapa + '.png'),
        fullPage: true,
      })
  }
  try {
    const restaurar = await page.request.post('/core/admin/semente')
    expect(restaurar.ok()).toBeTruthy()
    await page.goto('/retaguarda')
    await expect(page.locator('html')).toHaveAttribute('data-theme', tema)
    const conta = page.getByRole('row').filter({ hasText: 'Atlas Comércio' })
    await expect(conta).toContainText('248.930,15')
    const aba = page.getByRole('tab', { name: 'Boletos' })
    await aba.click()
    const linha = page.getByRole('row').filter({ hasText: '000101-2' })
    await expect(linha).toContainText('1.250,35')
    await expect(linha).toContainText('12345-6')
    const tamanho = page.viewportSize()
    if (dispositivo === 'tablet' && tamanho) await page.setViewportSize({ ...tamanho, width: 768 })
    await semRolagemLateral(page)
    await expect
      .poll(() =>
        linha.evaluate((tr) => {
          const celulas = tr.querySelectorAll('td')
          const valor = celulas[4].getBoundingClientRect()
          const acoes = celulas[5].getBoundingClientRect()
          return valor.right <= acoes.left
        }),
      )
      .toBe(true)
    if (dispositivo === 'tablet' && tamanho) await page.setViewportSize(tamanho)
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
    await capturar('boletos')
    const acao = linha.getByRole('button', { name: /Compensar/ })
    await acao.click()
    const dialogo = page.getByRole('alertdialog')
    await expect(dialogo).toContainText('Mercado Vale Azul')
    await dialogo.getByRole('button', { name: 'Cancelar' }).click()
    await expect(linha).toBeVisible()
    await acao.click()
    await expect(dialogo).toContainText('1.250,35')
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
    await capturar('confirmacao')
    await dialogo.getByRole('button', { name: 'Confirmar compensação' }).click()
    await expect(linha).toHaveCount(0)
    await expect(page.getByRole('row')).toHaveCount(4)
    await page.getByRole('tab', { name: 'Contas' }).click()
    await expect(conta).toContainText('250.180,50')
    await capturar('saldo')
    await aba.click()
    await expect(page.getByRole('row')).toHaveCount(4)
    await expect(linha).toHaveCount(0)
  } finally {
    try {
      await page.request.post('/core/admin/semente')
    } finally {
      await rmdir(trava)
    }
  }
})
