import { fileURLToPath } from 'node:url'
import { entrarDireto, expect, test } from '../support/fixtures'

// Complemento do QA para H6.10-a com as imagens reais de teste (PNG prontos, não gerados no teste).
const img = (nome: string) => fileURLToPath(new URL(`./fixtures-qa/${nome}`, import.meta.url))

test.describe('H6.10 Ler QR Code (QA)', () => {
  test('H6.10-a imagem de cobrança com valor mostra quem recebe e o valor', async ({ page }) => {
    await entrarDireto(page, '/banco/pix/ler-qr')
    await page.locator('input[type=file]').setInputFiles(img('qr-teste-papelaria-150.png'))
    await expect(page.getByRole('heading', { name: 'Confira o pagamento' })).toBeVisible()
    await expect(page.getByText(/Papelaria/).first()).toBeVisible()
    await expect(page.getByText(/R\$\s?150,/).first()).toBeVisible()
  })

  test('H6.10-a imagem de QR sem valor pede o valor antes de pagar', async ({ page }) => {
    await entrarDireto(page, '/banco/pix/ler-qr')
    await page.locator('input[type=file]').setInputFiles(img('qr-teste-cafe-sem-valor.png'))
    await expect(page.getByRole('heading', { name: 'Confira o pagamento' })).toBeVisible()
    await expect(page.getByText(/Caf[eé]/).first()).toBeVisible()
    await expect(page.getByRole('textbox', { name: /Valor/ })).toBeVisible()
  })
})
