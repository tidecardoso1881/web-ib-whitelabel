import { createRequire } from 'node:module'
import type { Page } from '@playwright/test'
import type axe from 'axe-core'
import { entrarDireto, expect, semRolagemLateral, test } from '../support/fixtures'

const tedPath = '/banco/transferencias/ted'
const nomeCadastrado = 'Livraria Serra de Vidro'
const sextaDeManha = '2026-12-11T14:00:00Z'
const axeScript = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

async function abrirTed(page: Page, instante = sextaDeManha) {
  await page.clock.setFixedTime(new Date(instante))
  await entrarDireto(page, tedPath)
  await expect(page.getByRole('heading', { name: 'Transferir por TED' })).toBeVisible()
}

async function escolherFavorecido(page: Page) {
  await page.getByRole('button', { name: 'Selecionar um favorecido cadastrado' }).click()
  await page.getByRole('combobox', { name: 'Favorecido', exact: true }).fill('Livraria')
  await page.getByRole('option', { name: nomeCadastrado }).click()
}

async function informarOperacao(page: Page, valor: string, finalidade: string) {
  await page.getByRole('textbox', { name: 'Valor', exact: true }).fill(valor)
  await page.getByRole('textbox', { name: 'Finalidade', exact: true }).fill(finalidade)
}

async function continuar(page: Page) {
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
}

async function autenticarTed(page: Page) {
  await page.getByRole('button', { name: 'Confirmar TED' }).click()
  const token = page.getByRole('dialog', { name: 'Confirme com o token' })
  await token.getByRole('textbox', { name: 'Número 1 de 6' }).click()
  await page.keyboard.type('123456')
  await token.getByRole('button', { name: 'Autenticar' }).click()
}

test.describe('H7.2 Transferir por TED', () => {
  test('H7.2-a valida banco e documento e preenche ao escolher favorecido', async ({ page }) => {
    await abrirTed(page)
    const banco = page.getByRole('combobox', { name: 'Banco', exact: true })
    const documento = page.getByRole('textbox', { name: 'CPF ou CNPJ' })
    await documento.fill('11.222.333/0001-80')
    await documento.blur()
    await expect(documento).toHaveAttribute('aria-invalid', 'true')
    await expect(documento).toHaveAccessibleDescription('Informe um CPF ou CNPJ válido.')
    await continuar(page)
    await expect(banco).toHaveAttribute('aria-invalid', 'true')
    await expect(banco).toHaveAccessibleDescription('Selecione o banco.')
    await expect(banco).toBeFocused()
    await escolherFavorecido(page)
    await expect(page.getByRole('textbox', { name: 'Nome ou razão social' })).toHaveValue(
      nomeCadastrado,
    )
    await expect(page.getByRole('textbox', { name: 'Agência' })).toHaveValue('0001')
    await expect(documento).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('H7.2-b revisa origem, destino, valor, data útil e finalidade', async ({ page }) => {
    await abrirTed(page)
    await escolherFavorecido(page)
    await informarOperacao(page, '12345', 'Compra de material')
    await expect(page.getByRole('radio', { name: 'Hoje', exact: true })).toBeChecked()
    await page.getByRole('radio', { name: 'Agendar', exact: true }).click()
    const data = page.getByRole('textbox', { name: 'Data da transferência' })
    await data.fill('12122026')
    await continuar(page)
    await expect(data).toHaveAttribute('aria-invalid', 'true')
    await expect(data).toHaveAccessibleDescription(/Escolha um dia útil/)
    await data.fill('14122026')
    await continuar(page)
    const revisao = page.getByRole('region', { name: 'Confira os dados da TED' })
    await expect(revisao.getByText(/Atlas Comércio de Alimentos/)).toBeVisible()
    await expect(revisao.getByText(/Livraria Serra de Vidro/)).toBeVisible()
    await expect(revisao.getByText(/R\$\s*123,45/)).toBeVisible()
    await expect(revisao.getByText('14/12/2026')).toBeVisible()
    await expect(revisao.getByText('Compra de material')).toBeVisible()
  })

  test('H7.2-c autentica, abre o comprovante e atualiza o extrato da Home', async ({ page }) => {
    await abrirTed(page)
    await escolherFavorecido(page)
    await informarOperacao(page, '12345', 'Compra de etiquetas')
    await continuar(page)
    await autenticarTed(page)
    await expect(page.getByText('TED realizada', { exact: false })).toBeVisible()
    await page.getByRole('link', { name: 'Ver comprovante' }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
    await expect(page.getByText(nomeCadastrado, { exact: true })).toBeVisible()
    await expect(page.getByText('Concluída', { exact: true }).first()).toBeVisible()

    await page.goto('/banco')
    await expect(page.getByRole('banner').getByText('R$ 248.806,70')).toBeVisible()
    await page.getByRole('button', { name: 'Organizar tela' }).click()
    await page
      .getByRole('radiogroup', { name: 'Tamanho do card Extrato' })
      .getByRole('radio', { name: 'Médio' })
      .click()
    await page.getByRole('button', { name: 'Salvar', exact: true }).click()
    await expect(
      page
        .getByRole('region', { name: 'Extrato' })
        .getByRole('link', { name: /^Compra de etiquetas/ }),
    ).toBeVisible()
  })

  test('H7.2-c registra a TED agendada como futura', async ({ page }) => {
    await abrirTed(page)
    await escolherFavorecido(page)
    await informarOperacao(page, '12345', 'Compra agendada de estojos')
    await page.getByRole('radio', { name: 'Agendar', exact: true }).click()
    await page.getByRole('textbox', { name: 'Data da transferência' }).fill('14122026')
    await continuar(page)
    await autenticarTed(page)
    await expect(page.getByText('TED agendada', { exact: false })).toBeVisible()
    await page.getByRole('link', { name: 'Ver comprovante' }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
    await expect(page.getByText('Agendada', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('14/12/2026', { exact: true })).toBeVisible()
    await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()
  })

  for (const caso of [
    { motivo: 'alçada', valor: '5000001' },
    { motivo: 'limite PF', valor: '3150001', documento: '123.456.789-09' },
  ]) {
    test(`H7.2-d envia TED acima de ${caso.motivo} para Aprovações sem mudar o saldo`, async ({
      page,
    }) => {
      await abrirTed(page)
      await escolherFavorecido(page)
      if (caso.documento) {
        await page.getByRole('textbox', { name: 'CPF ou CNPJ' }).fill(caso.documento)
      }
      await informarOperacao(page, caso.valor, 'Repasse de fornecedores')
      await continuar(page)
      await autenticarTed(page)
      await expect(page.getByText('Enviado para aprovação', { exact: false })).toBeVisible()
      await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()
      await page.goto('/banco')
      const fila = page.getByRole('region', { name: 'Aprovações' })
      const pagamentos = fila
        .getByRole('listitem')
        .filter({ hasText: 'Transferências e pagamentos' })
      await expect(pagamentos).toContainText('6 pendentes')
    })
  }

  test('H7.2-e depois das 17h de sexta, Hoje agenda para segunda-feira', async ({ page }) => {
    await abrirTed(page, '2026-12-11T20:15:00Z')
    await expect(page.getByRole('radio', { name: 'Hoje', exact: true })).toBeChecked()
    await expect(page.getByText('A TED será agendada para o próximo dia útil')).toBeVisible()
    await escolherFavorecido(page)
    await informarOperacao(page, '1250', 'Compra de envelopes')
    await continuar(page)
    await expect(page.getByText('14/12/2026')).toBeVisible()
    await autenticarTed(page)
    await expect(page.getByText('TED agendada', { exact: false })).toBeVisible()
  })

  test('H7.2-f salva o novo destinatário na lista de favorecidos', async ({ page }) => {
    await abrirTed(page)
    const nome = 'Papelaria Jardim de Nuvens'
    await page.getByRole('combobox', { name: 'Banco', exact: true }).click()
    await page.getByRole('option', { name: '001 - Banco Aurora' }).click()
    await page.getByRole('combobox', { name: 'Tipo de conta' }).click()
    await page.getByRole('option', { name: 'Conta corrente' }).click()
    await page.getByRole('textbox', { name: 'Agência' }).fill('0002')
    await page.getByRole('textbox', { name: 'Conta com dígito' }).fill('35310-3')
    await page.getByRole('textbox', { name: 'Nome ou razão social' }).fill(nome)
    await page.getByRole('textbox', { name: 'CPF ou CNPJ' }).fill('11.222.333/0001-81')
    await informarOperacao(page, '1250', 'Compra de envelopes')
    await continuar(page)
    await autenticarTed(page)
    await page.getByRole('checkbox', { name: 'Salvar como favorecido' }).click()
    await expect(page.getByText('Favorecido salvo')).toBeVisible()
    await page.getByRole('link', { name: 'Ver favorecidos' }).click()
    await page.getByRole('searchbox', { name: 'Buscar favorecidos' }).fill(nome)
    await expect(page.getByRole('row', { name: new RegExp(nome) })).toBeVisible()
  })

  test('H7.2 formulário TED tem contraste, rótulos e largura adequados', async ({ page }) => {
    await abrirTed(page)
    await page.getByRole('radio', { name: 'Agendar', exact: true }).click()
    await semRolagemLateral(page)
    await page.addScriptTag({ path: axeScript })
    // O menu de usuário do cabeçalho do portal fica fora da região de TED.
    const violacoes = await page.getByRole('main').evaluate(async (main) => {
      const auditor = (window as unknown as { axe: typeof axe }).axe
      const resultado = await auditor.run(main, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      })
      return resultado.violations.map(({ id, nodes }) => ({
        id,
        alvos: nodes.map(({ target }) => target),
      }))
    })
    expect(violacoes).toEqual([])
  })
})
