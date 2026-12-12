import type { Page } from '@playwright/test'
import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

// H13.2 Deixar o meu contato.
async function abrir(page: Page) {
  await entrarDireto(page, '/banco')
  await page.getByRole('button', { name: 'Quero o meu banco' }).click()
  return page.getByRole('dialog', { name: 'Quero o meu banco' })
}

test.describe('H13.2 Formulário de contato', () => {
  test('H13.2-a mostra os campos e marca nome, empresa e e-mail como obrigatórios', async ({
    page,
  }) => {
    const painel = await abrir(page)
    for (const nome of ['Nome', 'Empresa', 'E-mail']) {
      await expect(painel.getByRole('textbox', { name: nome })).toBeVisible()
      await expect(painel.getByRole('textbox', { name: nome })).toHaveAttribute('required', '')
    }
    for (const nome of ['Cargo (opcional)', 'Telefone (opcional)', 'Mensagem (opcional)']) {
      await expect(painel.getByRole('textbox', { name: nome })).toBeVisible()
    }
  })

  test('H13.2-b campo obrigatório vazio ou e-mail inválido mostra o erro e leva o foco', async ({
    page,
  }) => {
    const painel = await abrir(page)
    await painel.getByRole('button', { name: 'Enviar' }).click()
    await expect(painel.getByText('Informe seu nome')).toBeVisible()
    await expect(painel.getByRole('textbox', { name: 'Nome' })).toBeFocused()

    await painel.getByRole('textbox', { name: 'Nome' }).fill('Ana Souza')
    await painel.getByRole('textbox', { name: 'Empresa' }).fill('Loja Exemplo')
    await painel.getByRole('textbox', { name: 'E-mail' }).fill('ana@')
    await painel.getByRole('button', { name: 'Enviar' }).click()
    await expect(painel.getByText('Informe um e-mail válido')).toBeVisible()
    await expect(painel.getByRole('textbox', { name: 'E-mail' })).toBeFocused()
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
  })

  test('H13.2-c mostra que o link do banco vai junto', async ({ page }) => {
    const painel = await abrir(page)
    await expect(painel.getByText(/O link do seu banco vai junto/)).toBeVisible()
  })

  test('H13.2-d sem marcar o consentimento, não envia', async ({ page }) => {
    const painel = await abrir(page)
    await painel.getByRole('textbox', { name: 'Nome' }).fill('Ana Souza')
    await painel.getByRole('textbox', { name: 'Empresa' }).fill('Loja Exemplo')
    await painel.getByRole('textbox', { name: 'E-mail' }).fill('ana@empresa.com')
    await painel.getByRole('button', { name: 'Enviar' }).click()
    await expect(painel.getByText('Marque para podermos falar com você')).toBeVisible()
    await expect(painel.getByRole('checkbox')).toBeFocused()
    await expect(page.getByText('Recebemos seu pedido')).toHaveCount(0)
  })

  test('H13.2-e no tablet o teclado certo aparece e o botão Enviar continua visível', async ({
    page,
    dispositivo,
  }) => {
    test.skip(dispositivo !== 'tablet', 'critério do tablet')
    const painel = await abrir(page)
    await expect(painel.getByRole('textbox', { name: 'E-mail' })).toHaveAttribute(
      'inputmode',
      'email',
    )
    await expect(painel.getByRole('textbox', { name: 'Telefone (opcional)' })).toHaveAttribute(
      'inputmode',
      'tel',
    )
    await expect(painel.getByRole('button', { name: 'Enviar' })).toBeInViewport()
  })

  test('H13.2-f dentro do portal, o link enviado vai para /entrar#marca= e aplica a marca', async ({
    page,
    context,
  }) => {
    await entrarDireto(page, '/banco/extrato')
    await page.getByRole('button', { name: 'Quero o meu banco' }).click()
    const painel = page.getByRole('dialog', { name: 'Quero o meu banco' })
    await painel.getByRole('textbox', { name: 'Nome' }).fill('Ana Souza')
    await painel.getByRole('textbox', { name: 'Empresa' }).fill('Loja Exemplo')
    await painel.getByRole('textbox', { name: 'E-mail' }).fill('ana@empresa.com')
    await painel.getByRole('checkbox').click()
    await painel.getByRole('button', { name: 'Enviar' }).click()
    await expect(painel.getByText('Recebemos seu pedido')).toBeVisible()
    const enviado = await page.evaluate(() => sessionStorage.getItem('ib:lead-enviado'))
    const { linkMarca } = JSON.parse(enviado!) as { linkMarca: string }
    const origem = new URL(page.url()).origin
    expect(linkMarca.startsWith(`${origem}/entrar#marca=`)).toBe(true)

    // Em outra aba, o link abre a entrada e a marca é aplicada (o código sai do endereço).
    const outra = await context.newPage()
    await outra.goto(linkMarca)
    await expect(outra.getByLabel('CPF')).toBeVisible()
    await expect.poll(() => new URL(outra.url()).hash).toBe('')
  })
})
