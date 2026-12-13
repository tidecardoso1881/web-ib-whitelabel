import type { Page } from '@playwright/test'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const pagador = 'Armazém Lago de Cedro'
const pagadorNovo = 'Editora Luar de Cedro'
const hoje = '10122026'
const sabado = '12122026'

async function abrirEmissao(page: Page) {
  await page.clock.setFixedTime(new Date('2026-12-10T14:00:00Z'))
  await entrarDireto(page, '/banco/cobranca/emissao')
  await expect(page.getByRole('heading', { name: 'Pagador', exact: true })).toBeVisible()
}

async function escolherPagador(page: Page) {
  await page.getByRole('combobox', { name: 'Buscar pagador' }).fill('lago de cedro')
  await page.getByRole('option', { name: new RegExp(pagador) }).click()
}

async function preencherNovo(page: Page, documento: string) {
  await page.getByRole('radio', { name: 'Novo pagador' }).click()
  await page.getByRole('textbox', { name: 'Nome ou razão social' }).fill(pagadorNovo)
  await page.getByRole('textbox', { name: 'CPF ou CNPJ' }).fill(documento)
  await page.getByRole('textbox', { name: 'E-mail' }).fill('editora@example.test')
  await page.getByRole('textbox', { name: 'CEP' }).fill('12345-678')
  await page.getByRole('textbox', { name: 'Endereço' }).fill('Rua Cedro do Luar, 12')
  await page.getByRole('checkbox', { name: 'Salvar pagador' }).check()
}

async function continuar(page: Page) {
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
}

async function voltar(page: Page) {
  await page.getByRole('button', { name: 'Voltar', exact: true }).click()
}

async function escolherCedente(page: Page) {
  await page.getByRole('combobox', { name: 'Cedente' }).click()
  await page.getByRole('option', { name: 'Faturamento principal' }).click()
}

async function preencherCobranca(page: Page) {
  await escolherCedente(page)
  await page.getByRole('textbox', { name: 'Valor', exact: true }).fill('12345')
  await page.getByRole('textbox', { name: 'Vencimento', exact: true }).fill(hoje)
  await page.getByRole('textbox', { name: 'Descrição', exact: true }).fill('Serviço de edição')
}

async function digitarSenha(page: Page) {
  await page.getByRole('button', { name: 'Confirmar emissão' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Confirme a emissão' })
  const confirmar = dialogo.getByRole('button', { name: 'Confirmar', exact: true })
  await expect(confirmar).toBeDisabled()
  const tecla = dialogo.getByRole('button', { name: /^(?:0 ou \d|\d ou 0)$/ })
  for (let n = 0; n < 6; n++) await tecla.click()
  await expect(confirmar).toBeEnabled()
  await confirmar.click()
}

async function verificarAcessibilidade(page: Page) {
  // Exclui apenas o achado do avatar da Topbar já registrado na regressão E03.
  const avatar = await page
    .getByRole('button', { name: 'Menu de Marina Duarte' })
    .getAttribute('id')
  const violacoes = await violacoesDeAcessibilidade(page)
  expect(
    violacoes.filter(
      (violacao) =>
        !(
          violacao.startsWith('label-content-name-mismatch:') && violacao.endsWith(` -> #${avatar}`)
        ),
    ),
  ).toEqual([])
}

test.describe('H8.2 Emitir boleto', () => {
  test('H8.2-a busca cadastrado ou valida os dados de um novo pagador', async ({ page }) => {
    await abrirEmissao(page)
    await escolherPagador(page)
    await expect(page.getByRole('combobox', { name: 'Buscar pagador' })).toHaveValue(
      new RegExp(pagador),
    )
    await preencherNovo(page, '11.222.333/0001-80')
    await continuar(page)
    const documento = page.getByRole('textbox', { name: 'CPF ou CNPJ' })
    await expect(documento).toBeFocused()
    await expect(documento).toHaveAccessibleDescription('Confira o CPF ou CNPJ.')
    await documento.fill('11.222.333/0001-81')
    await expect(page.getByRole('checkbox', { name: 'Salvar pagador' })).toBeChecked()
    await continuar(page)
    await expect(page.getByRole('heading', { name: 'Cobrança', exact: true })).toBeFocused()
    await voltar(page)
    await expect(documento).toHaveValue('11.222.333/0001-81')
    await expect(page.getByRole('textbox', { name: 'CEP' })).toHaveValue('12345-678')
    await verificarAcessibilidade(page)
    await semRolagemLateral(page)
  })

  test('H8.2-b exige dia útil e mostra parcelas e fim da recorrência', async ({ page }) => {
    await abrirEmissao(page)
    await escolherPagador(page)
    await continuar(page)
    await escolherCedente(page)
    await page.getByRole('radio', { name: 'Parcelado' }).click()
    await page.getByRole('combobox', { name: 'Número de parcelas' }).click()
    await page.getByRole('option', { name: '3 parcelas', exact: true }).click()
    const valor = page.getByRole('textbox', { name: 'Valor total', exact: true })
    await valor.fill('299')
    const data = page.getByRole('textbox', { name: 'Primeiro vencimento' })
    await data.fill(sabado)
    await page.getByRole('textbox', { name: 'Descrição' }).fill('Serviço mensal')
    await continuar(page)
    await expect(data).toHaveAccessibleDescription(/Escolha um dia útil/)
    await expect(valor).toHaveAccessibleDescription(/pelo menos R\$ 1,00 por parcela/)
    await valor.fill('30001')
    await data.fill(hoje)
    const previa = page.getByRole('region', { name: 'Prévia das parcelas' })
    await expect(previa.getByRole('listitem')).toHaveCount(3)
    await expect(previa.getByRole('listitem').first()).toContainText(/R\$\s*100,01/)
    await expect(previa.getByRole('listitem').nth(1)).toContainText('11/01/2027')
    await expect(previa.getByRole('listitem').nth(2)).toContainText(/R\$\s*100,00/)
    await page.getByRole('radio', { name: 'Recorrente mensal' }).click()
    await continuar(page)
    const fim = page.getByRole('textbox', { name: 'Fim da recorrência' })
    await expect(fim).toHaveAccessibleDescription(/2 a 120 cobranças mensais/)
    await fim.fill('15022027')
    await expect(
      page.getByRole('region', { name: 'Prévia da recorrência' }).getByRole('listitem'),
    ).toHaveCount(3)
    await continuar(page)
    await expect(page.getByRole('heading', { name: 'Encargos', exact: true })).toBeFocused()
  })

  test('H8.2-c preenche o perfil padrão e valida encargos e desconto', async ({ page }) => {
    await abrirEmissao(page)
    await escolherPagador(page)
    await continuar(page)
    await preencherCobranca(page)
    await continuar(page)
    const juros = page.getByRole('textbox', { name: 'Juros ao mês' })
    const multa = page.getByRole('textbox', { name: 'Multa' })
    const desconto = page.getByRole('textbox', { name: 'Desconto', exact: true })
    await expect(juros).toHaveValue('1')
    await expect(multa).toHaveValue('2')
    await expect(desconto).toHaveValue('0')
    await expect(juros).toHaveAccessibleDescription(/Até 1% ao mês/)
    await juros.fill('1,01')
    await multa.fill('2,01')
    await desconto.fill('5')
    await continuar(page)
    await expect(juros).toBeFocused()
    await expect(juros).toHaveAccessibleDescription(/entre 0% e 1%/)
    await expect(multa).toHaveAccessibleDescription(/entre 0% e 2%/)
    await juros.fill('0,5')
    await multa.fill('1,5')
    await continuar(page)
    const limite = page.getByRole('textbox', { name: 'Desconto até' })
    await expect(limite).toBeFocused()
    await limite.fill(hoje)
    await continuar(page)
    await expect(page.getByRole('heading', { name: 'Revisão', exact: true })).toBeFocused()
    await expect(page.getByText('5% até 10/12/2026', { exact: true })).toBeVisible()
  })

  test('H8.2-d revisa os dados preservados e confirma com senha', async ({ page }) => {
    await abrirEmissao(page)
    await escolherPagador(page)
    await continuar(page)
    await preencherCobranca(page)
    await continuar(page)
    await continuar(page)
    const etapa = page.getByRole('list', { name: 'Etapas da emissão' })
    await expect(etapa.getByText('Revisão', { exact: true }).locator('..')).toHaveAttribute(
      'aria-current',
      'step',
    )
    await expect(page.getByText('Serviço de edição', { exact: true })).toBeVisible()
    await expect(page.getByText(/R\$\s*123,45/, { exact: true })).toBeVisible()
    await expect(page.getByText(pagador, { exact: true })).toBeVisible()
    await voltar(page)
    await voltar(page)
    await expect(page.getByRole('textbox', { name: 'Descrição' })).toHaveValue('Serviço de edição')
    await expect(page.getByRole('textbox', { name: 'Vencimento' })).toHaveValue('10/12/2026')
    await continuar(page)
    await continuar(page)
    await page.getByRole('button', { name: 'Confirmar emissão' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click()
    await expect(page.getByRole('button', { name: 'Confirmar emissão' })).toBeFocused()
    await verificarAcessibilidade(page)
    await digitarSenha(page)
    await expect(page.getByRole('heading', { name: 'Comprovante de emissão' })).toBeFocused()
  })

  test('H8.2-f pagador novo com documento já salvo mantém no boleto os dados confirmados e não duplica o cadastro', async ({
    page,
  }) => {
    // 1ª emissão: salva o pagador com o e-mail e o endereço de preencherNovo.
    await abrirEmissao(page)
    await preencherNovo(page, '123.456.789-09')
    await continuar(page)
    await preencherCobranca(page)
    await continuar(page)
    await continuar(page)
    await digitarSenha(page)
    await expect(page.getByText(/Boleto emitido com sucesso/)).toBeVisible()

    // 2ª emissão: mesmo documento, outro e-mail e outro endereço.
    await page.getByRole('button', { name: 'Emitir outro' }).click()
    await preencherNovo(page, '123.456.789-09')
    await page.getByRole('textbox', { name: 'E-mail' }).fill('outro@example.test')
    await page.getByRole('textbox', { name: 'Endereço' }).fill('Avenida Nova, 200')
    await continuar(page)
    await preencherCobranca(page)
    await continuar(page)
    await continuar(page)
    await expect(page.getByText('outro@example.test', { exact: true })).toBeVisible()
    await expect(page.getByText(/Avenida Nova, 200/)).toBeVisible()
    await digitarSenha(page)
    await expect(page.getByText(/Boleto emitido com sucesso/)).toBeVisible()

    // O cadastro continua com um pagador só para esse documento.
    await page.getByRole('button', { name: 'Emitir outro' }).click()
    await page.getByRole('radio', { name: 'Pagador cadastrado' }).click()
    const busca = page.getByRole('combobox', { name: 'Buscar pagador' })
    await busca.fill(pagadorNovo)
    await expect(page.getByRole('option', { name: new RegExp(pagadorNovo) })).toHaveCount(1)
  })

  test('H8.2-e comprovante permite copiar, baixar e enviar e aparece nas duas telas', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await abrirEmissao(page)
    await preencherNovo(page, '123.456.789-09')
    await continuar(page)
    await preencherCobranca(page)
    await continuar(page)
    await continuar(page)
    await digitarSenha(page)
    await expect(page.getByText(/Boleto emitido com sucesso/)).toBeVisible()
    await expect(page.getByRole('img', { name: 'Código de barras do boleto' })).toBeVisible()
    await page.getByRole('button', { name: 'Copiar linha digitável' }).click()
    await expect(page.getByText('Copiado', { exact: true })).toBeAttached()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^999\d{44}$/)
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Baixar PDF' }).click()
    expect((await download).suggestedFilename()).toMatch(/^boleto-\d{10}\.pdf$/)
    await page.getByRole('button', { name: 'Enviar por e-mail' }).click()
    await expect(page.getByText('Envio por e-mail simulado.')).toBeVisible()
    await semRolagemLateral(page)
    await verificarAcessibilidade(page)
    await page.getByRole('button', { name: 'Emitir outro' }).click()
    const busca = page.getByRole('combobox', { name: 'Buscar pagador' })
    // "Emitir outro" recarrega a lista de pagadores; a busca é refeita até a lista nova chegar.
    await expect(async () => {
      await busca.fill('')
      await busca.fill(pagadorNovo)
      await expect(page.getByRole('option', { name: new RegExp(pagadorNovo) })).toBeVisible({
        timeout: 1_000,
      })
    }).toPass()
    await page.goto('/banco/cobranca/gestao')
    const tabela = page.getByRole('table', { name: 'Boletos da conta' })
    await expect(tabela.getByRole('row', { name: new RegExp(pagadorNovo) })).toContainText(
      'A vencer',
    )
    await page.goto('/banco/cobranca')
    await expect(
      page.getByRole('region', { name: 'Próximos vencimentos' }).getByRole('link', {
        name: new RegExp(pagadorNovo),
      }),
    ).toBeVisible()
  })
})
