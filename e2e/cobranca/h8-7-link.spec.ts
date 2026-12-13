import { addDays } from 'date-fns'
import { cobrancaExtraPath } from '../../src/features/cobranca/comum/rotasCobranca'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const caminho = cobrancaExtraPath('link-de-pagamento')
const proximaSemana = () =>
  addDays(new Date(), 7).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })

test.describe('H8.7 Link de pagamento', () => {
  test('H8.7-a cria link de valor fixo com validade, meios de pagamento, cópia e QR Code', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await entrarDireto(page, caminho)
    await page.getByRole('button', { name: 'Novo link', exact: true }).click()
    const formulario = page.getByRole('dialog', { name: 'Novo link de pagamento' })
    await formulario.getByRole('button', { name: 'Criar link' }).click()
    await expect(formulario.getByRole('textbox', { name: 'Descrição' })).toBeFocused()
    await formulario.getByRole('textbox', { name: 'Descrição' }).fill('Reposição de material')
    await formulario.getByRole('textbox', { name: 'Valor', exact: true }).fill('18790')
    const validade = proximaSemana()
    await formulario.getByRole('textbox', { name: 'Validade' }).fill(validade)
    for (const meio of ['Boleto', 'Pix', 'Cartão']) {
      await formulario.getByRole('checkbox', { name: meio, exact: true }).check()
    }
    await expect(formulario.getByRole('textbox', { name: 'Valor', exact: true })).toHaveValue(
      /187,90/,
    )
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
    await formulario.getByRole('button', { name: 'Criar link' }).click()

    const resultado = page.getByRole('dialog', { name: 'Link criado' })
    await expect(resultado.getByText('Boleto, Pix, Cartão')).toBeVisible()
    await expect(resultado.getByText(validade)).toBeVisible()
    await expect(resultado.getByRole('img', { name: 'QR Code do link de pagamento' })).toBeVisible()
    const url = resultado.getByText(/^https:\/\/pagar\.exemplo\/[\w-]+$/)
    await expect(url).toBeVisible()
    await resultado.getByRole('button', { name: 'Copiar link de pagamento' }).click()
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(await url.innerText())

    await page.keyboard.press('Escape')
    await expect(resultado).toBeHidden()
    await page.reload()
    const linha = page.getByRole('row', { name: /Reposição de material/ })
    await expect(linha.getByText(/187,90/)).toBeVisible()
    await expect(linha.getByText('Ativo', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Ocultar valores', exact: true }).click()
    await expect(linha.getByLabel('Valor oculto')).toBeVisible()
    await expect(linha.getByText(/187,90/)).toHaveCount(0)
    await semRolagemLateral(page)
  })

  test('H8.7-b cria um link de valor aberto com um único meio', async ({ page }) => {
    await entrarDireto(page, caminho)
    await page.getByRole('button', { name: 'Novo link', exact: true }).click()
    const formulario = page.getByRole('dialog', { name: 'Novo link de pagamento' })
    await formulario.getByRole('textbox', { name: 'Descrição' }).fill('Contribuição para oficina')
    await formulario.getByRole('radio', { name: 'Valor aberto' }).check()
    await expect(formulario.getByRole('textbox', { name: 'Valor', exact: true })).toHaveCount(0)
    await formulario.getByRole('textbox', { name: 'Validade' }).fill(proximaSemana())
    await formulario.getByRole('checkbox', { name: 'Pix', exact: true }).check()
    await formulario.getByRole('button', { name: 'Criar link' }).click()
    const resultado = page.getByRole('dialog', { name: 'Link criado' })
    await expect(resultado.getByText('Valor aberto', { exact: true })).toBeVisible()
    await expect(resultado.getByText('Pix', { exact: true })).toBeVisible()
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
    await resultado.getByRole('button', { name: 'Fechar', exact: true }).click()
    await expect(
      page.getByRole('row', { name: /Contribuição para oficina/ }).getByText('Valor aberto'),
    ).toBeVisible()
  })

  test('H8.7-c lista links por situação e desativa um link ativo', async ({ page }) => {
    await entrarDireto(page, caminho)
    const ativo = page.getByRole('row', { name: /Aula de cerâmica/ })
    const pago = page.getByRole('row', { name: /Encomenda de luminária/ })
    const expirado = page.getByRole('row', { name: /Reserva de oficina/ })
    await expect(ativo.getByText('Ativo', { exact: true })).toBeVisible()
    await expect(pago.getByText('Pago', { exact: true })).toBeVisible()
    await expect(expirado.getByText('Expirado', { exact: true })).toBeVisible()
    // A regressão E03 já registra o achado do avatar da Topbar.
    const avatar = await page
      .getByRole('button', { name: 'Menu de Marina Duarte' })
      .getAttribute('id')
    const violacoes = await violacoesDeAcessibilidade(page)
    expect(
      violacoes.filter(
        (falha) =>
          !(falha.startsWith('label-content-name-mismatch:') && falha.endsWith(` -> #${avatar}`)),
      ),
    ).toEqual([])
    await expect(pago.getByRole('button', { name: 'Desativar', exact: true })).toHaveCount(0)
    await expect(expirado.getByRole('button', { name: 'Desativar', exact: true })).toHaveCount(0)
    await ativo.getByRole('button', { name: 'Desativar', exact: true }).click()
    const dialogo = page.getByRole('alertdialog', { name: 'Desativar este link?' })
    await dialogo.getByRole('button', { name: 'Desativar', exact: true }).click()
    await expect(ativo.getByText('Desativado', { exact: true })).toBeVisible()
    await page.reload()
    await expect(ativo.getByText('Desativado', { exact: true })).toBeVisible()
    await expect(ativo.getByRole('button', { name: 'Desativar', exact: true })).toHaveCount(0)
  })
})
