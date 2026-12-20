import { chromium, expect } from '@playwright/test'
import { join } from 'node:path'
import axe from 'axe-core'
const browser = await chromium.launch()
try {
  for (const colorScheme of ['light', 'dark']) {
    const tema = colorScheme === 'dark' ? 'escuro' : 'claro'
    const page = await browser.newPage({
      colorScheme,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    })
    const erros = []
    page.on('pageerror', (e) => erros.push(e.message))
    const tocar = async (name) =>
      page.getByRole('button', { name, exact: true }).tap({ timeout: 5000 })
    async function conferir(nome) {
      await expect(
        page.getByRole('heading', {
          name: nome === 'Entrar' ? 'Acesse sua conta' : nome,
          exact: true,
        }),
      ).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      )
      const falhas = await page.evaluate(async () => {
        const resultado = await window.axe.run({ runOnly: ['color-contrast', 'button-name'] })
        return resultado.violations.map(({ id, nodes }) => [id, nodes.map((n) => n.failureSummary)])
      })
      expect(falhas).toEqual([])
      if (process.env.PRINTS)
        await page.screenshot({
          path: join(process.env.PRINTS, nome.toLowerCase() + '-' + tema + '.png'),
          animations: 'disabled',
        })
    }
    await page.goto('http://127.0.0.1:' + process.env.PW_PORT)
    await page.addScriptTag({ content: axe.source })
    await conferir('Entrar')
    const resposta = page.waitForResponse((r) => r.url().endsWith('/api/contas'), { timeout: 6000 })
    await tocar('Entrar')
    const [conta] = (await (await resposta).json()).itens
    await expect(
      page
        .getByText(conta.saldo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), {
          exact: true,
        })
        .first(),
    ).toBeVisible()
    await expect(page.getByText('Carregando…')).toHaveCount(0)
    await conferir('Início')
    const extrato = page.waitForResponse((r) => r.url().includes('tamanho=100'), { timeout: 6000 })
    await tocar('Ver extrato')
    const { itens } = await (await extrato).json()
    for (const item of itens)
      await expect(
        page.getByText(item.contraparte, { exact: true }).filter({ visible: true }).first(),
      ).toBeVisible()
    await conferir('Extrato')
    await tocar('Voltar ao início')
    await tocar('Sair')
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
    expect(erros).toEqual([])
    console.log(tema, conta.saldo, itens.length)
    await page.close()
  }
} finally {
  await browser.close()
}
