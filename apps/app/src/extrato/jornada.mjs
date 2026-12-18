import { chromium, expect } from '@playwright/test'
import axe from 'axe-core'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'

const browser = await chromium.launch()
try {
  for (const colorScheme of ['light', 'dark']) {
    const page = await browser.newPage({
      colorScheme,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    })
    const erros = []
    page.on('pageerror', (e) => erros.push(e.message))
    await page.addInitScript(() => {
      navigator.share = async ({ text }) => {
        window.compartilhado = text
      }
    })
    await page.goto('http://127.0.0.1:' + process.env.PW_PORT)
    await page.addScriptTag({ content: axe.source })
    const botao = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const tocar = (name) => botao(name).tap({ timeout: 5000 })
    async function conferir(nome, altura) {
      await page.setViewportSize({ width: 390, height: altura })
      await page.evaluate(() =>
        document.querySelectorAll('div').forEach((el) => {
          el.scrollTop = 0
        }),
      )
      await page.waitForTimeout(250)
      const falhas = await page.evaluate(async () =>
        (await window.axe.run({ runOnly: ['color-contrast', 'button-name'] })).violations.map(
          (v) => [v.id, v.nodes.map((n) => n.failureSummary)],
        ),
      )
      expect(falhas).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      )
      if (process.env.PRINTS)
        await page.screenshot({ path: join(process.env.PRINTS, nome + '-' + colorScheme + '.png') })
      await page.setViewportSize({ width: 390, height: 844 })
    }
    await tocar('Entrar')
    await tocar('Ver extrato')
    await expect(botao(/^TED enviada,/)).toBeVisible()
    await conferir('extrato', 1250)
    await tocar('Recebidos')
    await expect(botao(/^TED enviada,/)).toHaveCount(0)
    await tocar('Agendados')
    await expect(page.getByText('Nenhuma movimentação encontrada.')).toBeVisible()
    await tocar('Últimos')
    await tocar('Filtrar por canal')
    await tocar('TED')
    await expect(botao(/^Pix recebido,/)).toHaveCount(0)
    await tocar('Filtrar por canal')
    await tocar('Todos os canais')
    const busca = page.getByRole('textbox', { name: 'Buscar' })
    await busca.fill('comercial')
    await expect(botao(/^TED enviada,/)).toHaveCount(0)
    await busca.fill('')
    await tocar('Consolidado')
    await conferir('consolidado', 1050)
    await tocar('Mensal')
    await tocar(/^Saldo de fechamento/)
    await expect(page.getByText(/^Entradas R/)).toBeVisible()
    const download = page.waitForEvent('download')
    await tocar(/^Baixar /)
    expect(await readFile(await (await download).path(), 'utf8')).toContain('TED enviada')
    await tocar('Movimentações')
    await tocar('Enviados')
    await tocar(/^TED enviada,/)
    await conferir('detalhes', 844)
    await tocar('2ª via do comprovante')
    await conferir('ted', 960)
    await tocar('Compartilhar')
    expect(await page.evaluate(() => window.compartilhado)).toContain('5.200,00')
    await tocar('Fechar')
    await tocar('Voltar ao extrato')
    await tocar('Últimos')
    await tocar(/^Pix recebido,/)
    await tocar('2ª via do comprovante')
    await conferir('pix', 1020)
    await tocar('Fazer novo Pix')
    await tocar('Voltar ao comprovante')
    await expect(botao('Voltar ao comprovante')).toHaveCount(0)
    await tocar('Fechar')
    await tocar('Ocultar valores')
    await expect(botao(/^Pix recebido,/)).toHaveAccessibleName(/•••/)
    const arquivo = page.waitForEvent('download')
    await tocar('Exportar relatório')
    expect(await readFile(await (await arquivo).path(), 'utf8')).not.toMatch(/\d,\d{2}/)
    await tocar(/^Pix recebido,/)
    await tocar('2ª via do comprovante')
    await tocar('Compartilhar')
    expect(await page.evaluate(() => window.compartilhado)).toContain('•••')
    await tocar('Fechar')
    await tocar('Voltar ao topo')
    expect(erros).toEqual([])
    await page.close()
    console.log(colorScheme, 'extrato e comprovantes OK')
  }
} finally {
  await browser.close()
}
