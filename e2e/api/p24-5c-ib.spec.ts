import { spawn } from 'node:child_process'
import { entrarDireto, expect, test } from '../support/fixtures'

test('P24-5c saldo, ajuste e TEF nos extratos das duas contas', async ({
  page,
  request,
  baseURL,
}, info) => {
  test.setTimeout(120_000)
  // Cada projeto recebe uma semente própria. Não altera a demonstração de quem roda o teste.
  const porta = Number(new URL(baseURL ?? '').port) + 100 + 20 * info.parallelIndex
  const url = 'http://127.0.0.1:' + porta
  const servidor = spawn(
    process.execPath,
    ['scripts/servir-apps.mjs', 'dev', '--port', String(porta), '--host', '127.0.0.1'],
    {
      env: { ...process.env, CORE_DADOS: info.outputPath('core'), VITE_MODO_ADMIN: 'false' },
      stdio: ['ignore', 'ignore', 'inherit'],
      windowsHide: true,
    },
  )
  try {
    await expect
      .poll(
        async () => {
          if (servidor.exitCode !== null) throw new Error('Servidor encerrado')
          return request.get(url + '/api/contas', { headers: { 'X-Sessao': 'usuario-demo' } }).then(
            (r) => r.status(),
            () => 0,
          )
        },
        { timeout: 30000 },
      )
      .toBe(200)
    const saldo = page.locator('header').getByText(/R\$/).first()
    await entrarDireto(page, url + '/banco')
    await expect(saldo).toContainText('248.930,15', { timeout: 30000 })
    await page.screenshot({ path: info.outputPath('inicial.png') })
    const painel = await page.context().newPage()
    await painel.goto(url + '/retaguarda')
    await painel.getByRole('combobox').click()
    await painel.getByRole('option', { name: /Atlas/ }).click()
    await painel.getByLabel('Valor', { exact: true }).fill('10,00')
    await painel.getByLabel('Motivo').fill('Conferência do saldo')
    await painel.getByRole('button', { name: 'Revisar ajuste' }).click()
    await painel.getByRole('button', { name: 'Confirmar ajuste' }).click()
    await expect(painel.getByRole('row').filter({ hasText: 'Atlas' })).toContainText('248.940,15')
    await painel.screenshot({ path: info.outputPath('retaguarda.png'), fullPage: true })
    await painel.close()
    await page.reload()
    await expect(saldo).toContainText('248.940,15')
    await page.screenshot({ path: info.outputPath('ajuste.png') })
    await page.goto(url + '/banco/extrato')
    await expect(page.getByRole('row').filter({ hasText: 'Ajuste a crédito' })).toContainText(
      '10,00',
    )
    await expect(saldo).toContainText('248.940,15')
    await page.screenshot({ path: info.outputPath('antes.png') })
    await page.goto(url + '/banco/transferencias/tef')
    await page.getByRole('combobox', { name: 'Conta do grupo' }).click()
    await page.getByRole('option', { name: /Nova Rota/ }).click()
    await page.getByRole('textbox', { name: 'Valor da transferência' }).fill('9123')
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByRole('button', { name: 'Confirmar TEF' }).click()
    const token = page.getByRole('dialog', { name: 'Confirme com o token' })
    await token.getByRole('textbox', { name: 'Número 1 de 6' }).fill('123456')
    await token.getByRole('button', { name: 'Autenticar' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'TEF realizada' })).toBeVisible()
    await expect(saldo).toContainText('248.848,92')
    await page.goto(url + '/banco/extrato')
    const saida = page.getByRole('row').filter({ hasText: 'TEF enviada' })
    await expect(saida).toContainText('Nova Rota')
    await expect(saida).toContainText('91,23')
    await expect(saldo).toContainText('248.848,92')
    await page.screenshot({ path: info.outputPath('depois.png') })
    await saida.getByRole('link', { name: /Ver comprovante/ }).click()
    await expect(page.getByRole('article')).toContainText('91,23')
    await page.getByRole('button', { name: /^Menu de / }).click()
    await page.getByRole('menuitem', { name: 'Trocar de conta' }).click()
    await page.getByRole('button', { name: /Nova Rota/ }).click()
    await expect(saldo).toContainText('1.082.509,13')
    await page.goto(url + '/banco/extrato')
    const credito = page.getByRole('row').filter({ hasText: 'TEF recebida' })
    await expect(credito).toContainText('Atlas')
    await expect(credito).toContainText('91,23')
    await page.screenshot({ path: info.outputPath('destino.png') })
  } finally {
    servidor.kill()
  }
})
