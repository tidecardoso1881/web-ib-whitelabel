import type { Page } from '@playwright/test'
import {
  digitarToken,
  entrarDireto,
  expect,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

// H6.8 Devolver Pix (gestao-projeto/produto/epicos/E06-pix.md). Conta Atlas, carga inicial.
const EXTRATO = '/banco/pix/extrato'

async function senha(page: Page) {
  const dialogo = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = dialogo.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await dialogo.getByRole('button', { name: 'Confirmar' }).click()
}

/** Abre "Devolver" do primeiro Pix recebido do Extrato e devolve o id dele (do endereço). */
async function abrirDevolver(page: Page) {
  await entrarDireto(page, EXTRATO)
  await page
    .getByRole('link', { name: /^Devolver Pix recebido/ })
    .first()
    .click()
  await expect(page).toHaveURL(/\/banco\/pix\/devolver\//)
  return decodeURIComponent(new URL(page.url()).pathname.split('/').pop()!)
}

const dinheiro = (texto: string) => Number(texto.replace(/[^\d,]/g, '').replace(',', '.'))

const disponivel = async (page: Page) =>
  dinheiro(
    await page
      .getByText('Disponível para devolver')
      .locator('xpath=following-sibling::dd')
      .innerText(),
  )

async function motivo(page: Page, nome: string) {
  await page.getByRole('combobox', { name: 'Motivo' }).click()
  await page.getByRole('option', { name: nome }).click()
}

test.describe('H6.8 Devolver Pix', () => {
  test('H6.8-a "Devolver" abre a tela com os dados do Pix e o valor que ainda pode ser devolvido', async ({
    page,
  }) => {
    await abrirDevolver(page)
    await expect(page.getByRole('heading', { level: 1, name: 'Devolver Pix' })).toBeVisible()
    await expect(page.getByText('Valor recebido')).toBeVisible()
    expect(await disponivel(page)).toBeGreaterThan(0)
    // label-content-name-mismatch: botão do avatar ("MD" x "Menu de ..."), achado antigo da base.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H6.8-b valor acima do disponível ou motivo vazio são recusados antes da senha', async ({
    page,
  }) => {
    await abrirDevolver(page)
    await page.getByRole('radio', { name: 'Parte do valor' }).click()
    await page.getByRole('textbox', { name: 'Valor a devolver' }).fill('99999999')
    await page.getByRole('button', { name: 'Devolver Pix' }).click()
    await expect(page.getByText(/passa do disponível/)).toBeVisible()
    await expect(page.getByText('Escolha um motivo')).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Senha eletrônica' })).toHaveCount(0)

    await motivo(page, 'Outro')
    await page.getByRole('textbox', { name: 'Valor a devolver' }).fill('1000')
    await page.getByRole('button', { name: 'Devolver Pix' }).click()
    await expect(page.getByRole('textbox', { name: 'Conte o motivo' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  test('H6.8-b devolução parcial com motivo e token mostra o comprovante da devolução', async ({
    page,
  }) => {
    await abrirDevolver(page)
    await page.getByRole('radio', { name: 'Parte do valor' }).click()
    await page.getByRole('textbox', { name: 'Valor a devolver' }).fill('1000')
    await motivo(page, 'Valor errado')
    await page.getByRole('button', { name: 'Devolver Pix' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    const comprovante = page.getByRole('region', { name: 'Pix devolvido' })
    await expect(comprovante).toBeVisible()
    await expect(comprovante.getByText(/R\$\s?10,00/)).toBeVisible()
    await expect(comprovante.getByText('Valor errado')).toBeVisible()
  })

  test('H6.8-c a devolução aparece no Extrato, o disponível diminui e, devolvido por inteiro, o botão some', async ({
    page,
  }) => {
    const id = await abrirDevolver(page)
    const antes = await disponivel(page)
    await page.getByRole('radio', { name: 'Parte do valor' }).click()
    await page.getByRole('textbox', { name: 'Valor a devolver' }).fill('1000')
    await motivo(page, 'Pagamento em duplicidade')
    await page.getByRole('button', { name: 'Devolver Pix' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    await expect(page.getByRole('region', { name: 'Pix devolvido' })).toBeVisible()

    await page.getByRole('link', { name: 'Voltar ao Extrato Pix' }).click()
    await expect(
      page.getByRole('link', { name: /^Ver comprovante: Pix devolvido/ }).first(),
    ).toBeVisible()

    // Pelo endereço, porque os dois Pix do mesmo cliente têm o mesmo nome na lista.
    await page.goto(`/banco/pix/devolver/${encodeURIComponent(id)}`)
    expect(await disponivel(page)).toBeCloseTo(antes - 10, 2)

    await motivo(page, 'Não reconheço')
    await page.getByRole('button', { name: 'Devolver Pix' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    await expect(page.getByRole('region', { name: 'Pix devolvido' })).toBeVisible()

    await page.getByRole('link', { name: 'Voltar ao Extrato Pix' }).click()
    await expect(
      page.locator(`a[href="/banco/pix/devolver/${encodeURIComponent(id)}"]`),
    ).toHaveCount(0)
  })

  test('H6.8-d acima do limite Pix disponível, a devolução não é gravada e mostra o erro', async ({
    page,
  }) => {
    const par = { total: 1, disponivel: 0, cadastrados: 0, naoCadastrados: 0 }
    await page.addInitScript((limite) => {
      const tipos = Object.fromEntries(
        ['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras'].map((t) => [
          t,
          { pj: limite, pf: limite },
        ]),
      )
      localStorage.setItem(
        'ib:limites:atlas',
        JSON.stringify({ v: 1, data: { periodo: 'Diário', tipos, horarios: [] } }),
      )
    }, par)
    const id = await abrirDevolver(page)
    const antes = await disponivel(page)
    await motivo(page, 'Valor errado')
    await page.getByRole('button', { name: 'Devolver Pix' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    await expect(page.getByText('Valor acima do limite Pix disponível agora.')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Pix devolvido' })).toHaveCount(0)
    await page.goto(`/banco/pix/devolver/${encodeURIComponent(id)}`)
    expect(await disponivel(page)).toBe(antes)
  })

  test('H6.8-e com "Ocultar valores" a ajuda e o erro do valor não mostram o número', async ({
    page,
  }) => {
    await abrirDevolver(page)
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await page.getByRole('radio', { name: 'Parte do valor' }).click()
    await expect(page.getByText('Até o valor disponível')).toBeVisible()
    await page.getByRole('textbox', { name: 'Valor a devolver' }).fill('99999999')
    await motivo(page, 'Valor errado')
    await page.getByRole('button', { name: 'Devolver Pix' }).click()
    await expect(page.getByText('O valor passa do disponível')).toBeVisible()
    await expect(page.getByText(/R\$\s?\d/)).toHaveCount(0)
  })

  test('H6.8-f o Pix recebido da Home (endereço do "Devolver" do widget, id m2) abre a devolução dele', async ({
    page,
  }) => {
    // O widget Extrato da Home só mostra a lista no tamanho maior; o link dele leva a este endereço.
    await entrarDireto(page, '/banco/pix/devolver/m2')
    await expect(page.getByRole('heading', { level: 1, name: 'Devolver Pix' })).toBeVisible()
    await expect(page.getByText('Comercial Sol Ltda.')).toBeVisible()
    await expect(page.getByText('Não encontramos esse Pix recebido')).toHaveCount(0)
    expect(await disponivel(page)).toBe(3450)
  })
})
