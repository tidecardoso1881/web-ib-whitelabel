import type { Page } from '@playwright/test'
import { entrarDireto, expect, test } from '../support/fixtures'

// H13.3 Saber que deu certo. O envio de demonstração falha com o e-mail falha@teste.com.
async function preencher(page: Page, email: string) {
  await entrarDireto(page, '/banco')
  await page.getByRole('button', { name: 'Quero o meu banco' }).click()
  const painel = page.getByRole('dialog', { name: 'Quero o meu banco' })
  await painel.getByRole('textbox', { name: 'Nome' }).fill('Ana Souza')
  await painel.getByRole('textbox', { name: 'Empresa' }).fill('Loja Exemplo')
  await painel.getByRole('textbox', { name: 'E-mail' }).fill(email)
  await painel.getByRole('checkbox').click()
  await painel.getByRole('button', { name: 'Enviar' }).click()
  return painel
}

test.describe('H13.3 Confirmação do pedido', () => {
  test('H13.3-a o envio dá certo e mostra o próximo passo', async ({ page }) => {
    const painel = await preencher(page, 'ana@empresa.com')
    await expect(painel.getByText('Recebemos seu pedido')).toBeVisible()
    await expect(painel.getByText(/em até 1 dia útil/)).toBeVisible()
  })

  test('H13.3-b quando o envio falha, os dados ficam e dá para tentar de novo', async ({
    page,
  }) => {
    const painel = await preencher(page, 'falha@teste.com')
    await expect(painel.getByText('Não conseguimos enviar o seu pedido')).toBeVisible()
    await expect(painel.getByRole('textbox', { name: 'Nome' })).toHaveValue('Ana Souza')
    await expect(painel.getByRole('textbox', { name: 'E-mail' })).toHaveValue('falha@teste.com')
    await expect(painel.getByRole('button', { name: 'Tentar de novo' })).toBeEnabled()
  })

  test('H13.3-c depois de enviar, o botão mostra que já foi enviado e deixa mandar outra', async ({
    page,
  }) => {
    const painel = await preencher(page, 'ana@empresa.com')
    await expect(painel.getByText('Recebemos seu pedido')).toBeVisible()
    await painel.getByRole('button', { name: 'Fechar', exact: true }).click()
    await page.getByRole('button', { name: 'Quero o meu banco' }).click()
    await expect(page.getByText('Seu pedido já foi enviado')).toBeVisible()
    await page.getByRole('button', { name: 'Enviar outra mensagem' }).click()
    await expect(page.getByRole('textbox', { name: 'Nome' })).toBeVisible()
  })
})
