import { readFile } from 'node:fs/promises'
import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

test.describe('H5.6 Exportar extrato', () => {
  test('H5.6-a baixa PDF e CSV com o período e os filtros aplicados', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-06-18T15:00:00Z'))
    await entrarDireto(
      page,
      '/banco/extrato?de=2026-06-12&ate=2026-06-18&tipo=saidas&canal=Boleto&min=400&max=500&q=papelaria',
    )
    await page.getByRole('button', { name: 'Exportar', exact: true }).click()
    const dialogo = page.getByRole('dialog', { name: 'Exportar extrato' })
    await expect(dialogo.getByText('12/06/2026 a 18/06/2026')).toBeVisible()
    expect(await violacoesDeAcessibilidade(page)).toEqual([])

    const nome = 'extrato-atlas-2026-06-12-2026-06-18'
    const [csv] = await Promise.all([
      page.waitForEvent('download'),
      dialogo.getByRole('button', { name: 'Baixar CSV' }).click(),
    ])
    expect(csv.suggestedFilename()).toBe(`${nome}.csv`)
    const bytes = await readFile(await csv.path())
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    expect(bytes.toString('utf8').trim().split('\r\n')).toEqual([
      'Data;Hora;Canal;Descrição;Contraparte;Situação;Valor (R$)',
      '16/06/2026;10:00;Boleto;Boleto pago;Papelaria Fio Dourado;Efetivado;-425,90',
    ])

    const [pdf] = await Promise.all([
      page.waitForEvent('download'),
      dialogo.getByRole('button', { name: 'Baixar PDF' }).click(),
    ])
    expect(pdf.suggestedFilename()).toBe(`${nome}.pdf`)
    const pdfTexto = await readFile(await pdf.path(), 'latin1')
    expect(pdfTexto).toMatch(/^%PDF-/)
    expect(pdfTexto).toContain('Papelaria Fio Dourado')
    expect(pdfTexto).toContain('-425,90')
    expect(pdfTexto).not.toContain('Café Pátio das Flores')
  })
})
