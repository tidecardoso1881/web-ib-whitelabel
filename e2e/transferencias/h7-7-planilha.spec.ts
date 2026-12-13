import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { digitarToken, entrarDireto, expect, semRolagemLateral, test } from '../support/fixtures'

const rota = '/banco/transferencias/planilha'
const aprovacoesPath = '/banco/aprovacoes'
const extratoPath = '/banco/extrato'
const hoje = '2026-12-11'
const futuro = '2026-12-14'
const colunas = [
  'nome',
  'documento',
  'banco',
  'agência',
  'conta',
  'tipo',
  'chave Pix',
  'valor',
  'data',
  'descrição',
]
const descricaoPresente = 'Manutenção do Porto de Nuvens'
const descricaoFutura = 'Reposição da Casa das Palmeiras'
const primeira = [
  'Oficina Porto de Nuvens',
  '11.222.333/0001-81',
  '001',
  '1234',
  '12345-6',
  'TED',
  '',
  '50,00',
  hoje,
  descricaoPresente,
]
const segunda = [
  'Marcenaria Casa das Palmeiras',
  '123.456.789-09',
  '001',
  '2345',
  '87654-3',
  'TED',
  '',
  '45,20',
  futuro,
  descricaoFutura,
]

async function abrirPlanilha(page: Page) {
  await page.clock.setFixedTime(new Date(`${hoje}T14:00:00Z`))
  await entrarDireto(page, rota, 'atelie-verde')
  await expect(page.getByRole('heading', { name: 'Transferir por planilha' })).toBeVisible()
}

function textoCsv(linhas: string[][], separador = ';') {
  return [
    colunas.join(separador),
    ...linhas.map((linha) =>
      linha.map((campo) => `"${campo.replaceAll('"', '""')}"`).join(separador),
    ),
  ].join('\r\n')
}

async function escolherArquivo(page: Page, nome: string, conteudo: string, mimeType = 'text/csv') {
  await page
    .getByLabel('Escolher arquivo CSV')
    .setInputFiles({ name: nome, mimeType, buffer: Buffer.from(conteudo) })
}

async function usarExemplo(page: Page) {
  await page.getByRole('button', { name: 'Usar planilha de exemplo' }).click()
  await expect(page.getByRole('table', { name: 'Linhas da planilha' })).toBeVisible()
}

function indicador(page: Page, rotulo: string) {
  return page
    .getByRole('region', { name: 'Revisar planilha' })
    .getByText(rotulo, { exact: true })
    .locator('..')
    .locator('dd')
}

async function enviarLote(
  page: Page,
  nomeArquivo: string,
  linhas: string[][],
  conferirRecusa = false,
) {
  await escolherArquivo(page, nomeArquivo, textoCsv(linhas))
  await page.getByRole('button', { name: 'Enviar para aprovação' }).click()
  const token = page.getByRole('dialog', { name: 'Confirme com o token' })
  const primeiroDigito = token.getByRole('textbox', { name: 'Número 1 de 6' })
  if (conferirRecusa) {
    await primeiroDigito.click()
    await page.keyboard.type('000000')
    await token.getByRole('button', { name: 'Autenticar' }).click()
    await expect(token.getByRole('alert')).toContainText('Token inválido ou expirado.')
  }
  await primeiroDigito.click()
  await page.keyboard.type('123456')
  await token.getByRole('button', { name: 'Autenticar' }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Lote enviado para aprovação' }),
  ).toBeVisible()
}

async function abrirPendencia(page: Page, nomeArquivo: string) {
  const tabelaPendencias = page.getByRole('table', { name: 'Pendências de aprovação' })
  const pendencia = tabelaPendencias.getByRole('row').filter({ hasText: nomeArquivo })
  await expect(pendencia).toHaveCount(1)
  await pendencia.getByRole('button', { name: /Detalhes de/ }).click()
  return page.getByRole('dialog', { name: 'Detalhes da pendência' })
}

async function baixarRetorno(page: Page, arquivo: string) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: `Baixar retorno de ${arquivo}` }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^retorno-.*\.csv$/)
  return readFile(await download.path(), 'utf8')
}

test('H7.7-a baixa o CSV modelo e carrega o exemplo com doze linhas', async ({ page }) => {
  await abrirPlanilha(page)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Baixar modelo' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('modelo-transferencias.csv')
  const modelo = await readFile(await download.path(), 'utf8')
  expect(modelo.replace(/^\uFEFF/, '').split(/\r?\n/)[0]).toBe(colunas.join(';'))
  await usarExemplo(page)
  await expect(indicador(page, 'Total de linhas')).toHaveText('12')
  await expect(indicador(page, 'Linhas válidas')).toHaveText('10')
  await expect(indicador(page, 'Linhas com erro')).toHaveText('2')
  await semRolagemLateral(page)
})

test('H7.7-b importa CSV por escolha ou arraste e apresenta os motivos de erro', async ({
  page,
}) => {
  await abrirPlanilha(page)
  await escolherArquivo(
    page,
    'fornecedores.csv',
    textoCsv([
      primeira,
      primeira.map((valor, indice) => (indice === 1 ? '111.111.111-11' : valor)),
      primeira.map((valor, indice) => (indice === 7 ? '0,00' : valor)),
      primeira.map((valor, indice) => (indice === 8 ? '2026-12-10' : valor)),
      primeira.map((valor, indice) => (indice === 2 ? '998' : valor)),
    ]),
  )
  await expect(indicador(page, 'Total de linhas')).toHaveText('5')
  await expect(indicador(page, 'Linhas válidas')).toHaveText('1')
  await expect(indicador(page, 'Linhas com erro')).toHaveText('4')
  await expect(indicador(page, 'Valor total válido')).toHaveText(/R\$\s*50,00/)
  const tabela = page.getByRole('table', { name: 'Linhas da planilha' })
  for (const motivo of [
    'Documento inválido.',
    'Valor deve ser maior que zero.',
    'Data passada. Escolha hoje ou uma data futura.',
    'Banco desconhecido.',
  ]) {
    await expect(tabela.getByText(motivo, { exact: true })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Importar outro arquivo' }).click()
  const arquivo = await page.evaluateHandle(
    (csv) => {
      const transferencia = new DataTransfer()
      transferencia.items.add(new File([csv], 'separador-virgula.csv', { type: 'text/csv' }))
      return transferencia
    },
    `\uFEFF${textoCsv([primeira], ',')}`,
  )
  await page
    .getByLabel('Escolher arquivo CSV')
    .locator('..')
    .dispatchEvent('drop', { dataTransfer: arquivo })
  await arquivo.dispose()
  await expect(tabela).toBeVisible()
  await expect(indicador(page, 'Linhas válidas')).toHaveText('1')
  await expect(indicador(page, 'Valor total válido')).toHaveText(/R\$\s*50,00/)
})

test('H7.7-c recalcula os totais ao corrigir e remover linhas na tabela', async ({ page }) => {
  await abrirPlanilha(page)
  await usarExemplo(page)
  const enviar = page.getByRole('button', { name: 'Enviar para aprovação' })
  await expect(enviar).toBeDisabled()
  const valorTotal = indicador(page, 'Valor total válido')
  const totalAntes = await valorTotal.innerText()
  await page.getByRole('button', { name: 'Abrir detalhes de linha 12', exact: true }).click()
  const editor = page.getByRole('form', { name: 'Editar linha 12' })
  const valor = editor.getByRole('textbox', { name: 'Valor', exact: true })
  await expect(valor).toHaveAccessibleDescription('Valor deve ser maior que zero.')
  await valor.fill('45,25')
  await editor.getByRole('button', { name: 'Salvar linha' }).click()
  await expect(indicador(page, 'Linhas com erro')).toHaveText('1')
  await expect(valorTotal).not.toHaveText(totalAntes)
  await page.getByRole('button', { name: 'Remover linhas com erro' }).click()
  await expect(indicador(page, 'Total de linhas')).toHaveText('11')
  await expect(indicador(page, 'Linhas válidas')).toHaveText('11')
  await expect(indicador(page, 'Linhas com erro')).toHaveText('0')
  await expect(enviar).toBeEnabled()
  await page.getByRole('button', { name: 'Ocultar valores' }).click()
  await expect(valorTotal).toHaveText('R$ •••')
  await semRolagemLateral(page)
})

test('H7.7-d autentica um lote, gera uma pendência e efetiva cada linha após a aprovação', async ({
  page,
}) => {
  const arquivo = 'fornecedores-do-mes.csv'
  await abrirPlanilha(page)
  await enviarLote(page, arquivo, [primeira, segunda], true)
  await page.goto(aprovacoesPath)
  const detalhe = await abrirPendencia(page, arquivo)
  await expect(detalhe.getByText('Lote', { exact: true })).toBeVisible()
  await expect(detalhe.getByText(/R\$\s*95,20/)).toBeVisible()
  const itens = detalhe.getByRole('table', { name: 'Itens do lote' })
  await expect(itens.getByRole('row')).toHaveCount(3)
  await expect(itens.getByText(primeira[0])).toBeVisible()
  await expect(itens.getByText(segunda[0])).toBeVisible()
  await expect(itens.getByText(primeira[1], { exact: true })).toHaveCount(0)
  await detalhe.getByRole('button', { name: 'Aprovar', exact: true }).click()
  await digitarToken(page, '123456')
  const aviso = page.getByRole('status').filter({ hasText: 'Pendência aprovada' })
  await expect(aviso).toBeVisible()
  await expect(aviso.getByRole('link', { name: 'Ver comprovante', exact: true })).toHaveCount(0)

  await aviso.getByRole('link', { name: 'Ver lançamentos no Extrato', exact: true }).click()
  await expect(page).toHaveURL(extratoPath)
  const efetivada = page.getByRole('row').filter({ hasText: descricaoPresente })
  await expect(efetivada).toHaveCount(1)
  await expect(efetivada).toContainText(primeira[0])
  const futura = page
    .getByRole('table', { name: 'Lançamentos futuros' })
    .getByRole('row')
    .filter({ hasText: descricaoFutura })
  await expect(futura).toHaveCount(1)
  await expect(futura).toContainText('14/12/2026')

  await page.goto(rota)
  await page.getByRole('tab', { name: 'Lotes enviados' }).click()
  const processado = page.getByRole('row').filter({ hasText: arquivo })
  await expect(processado).toContainText('Processado')
  const retorno = await baixarRetorno(page, arquivo)
  expect(retorno).toContain('"Efetivado"')
  expect(retorno).toContain('"Agendado"')
})

test('H7.7-e mostra situação, quantidade e total e exporta o retorno de cada pagamento', async ({
  page,
}) => {
  const arquivo = 'retorno-fornecedores.csv'
  await abrirPlanilha(page)
  await enviarLote(page, arquivo, [primeira, segunda])
  const lote = page
    .getByRole('table', { name: 'Lotes enviados' })
    .getByRole('row')
    .filter({ hasText: arquivo })
  await expect(lote).toContainText('Aguardando aprovação')
  await expect(lote.getByRole('cell', { name: '2', exact: true })).toBeVisible()
  await expect(lote).toContainText(/R\$\s*95,20/)
  const aguardando = await baixarRetorno(page, arquivo)
  expect(aguardando).toContain(
    '"Oficina Porto de Nuvens";"TED";"11/12/2026";"50,00";"Aguardando aprovação"',
  )
  expect(aguardando).toContain(
    '"Marcenaria Casa das Palmeiras";"TED";"14/12/2026";"45,20";"Aguardando aprovação"',
  )

  await page.goto(aprovacoesPath)
  const pendencia = await abrirPendencia(page, arquivo)
  await pendencia.getByRole('button', { name: 'Reprovar', exact: true }).click()
  const motivo = 'Conferir os dados dos fornecedores.'
  await page.getByRole('textbox', { name: 'Motivo' }).fill(motivo)
  await page.getByRole('button', { name: 'Confirmar reprovação' }).click()
  await expect(page.getByText('Pendência reprovada')).toBeVisible()

  await page.goto(rota)
  await page.getByRole('tab', { name: 'Lotes enviados' }).click()
  await expect(lote).toContainText('Reprovado')
  await expect(lote).toContainText(motivo)
  await page.getByRole('button', { name: 'Ocultar valores' }).click()
  await expect(lote).toContainText('R$ •••')
  const reprovado = await baixarRetorno(page, arquivo)
  expect(reprovado.match(/"Valor oculto";"Reprovado"/g)).toHaveLength(2)
  expect(reprovado).toContain(motivo)
  expect(reprovado).not.toContain('50,00')
  await semRolagemLateral(page)
})

test('H7.7-f rejeita arquivo de outro tipo e CSV acima de 500 linhas e mantém a importação disponível', async ({
  page,
}) => {
  await abrirPlanilha(page)
  await escolherArquivo(page, 'fornecedores.txt', 'Não é CSV.', 'text/plain')
  await expect(
    page.getByRole('alert').filter({ hasText: 'Tipo de arquivo não aceito. Use .csv.' }),
  ).toBeVisible()
  await escolherArquivo(
    page,
    'muitas-linhas.csv',
    textoCsv(Array.from({ length: 501 }, () => primeira)),
  )
  await expect(
    page.getByRole('alert').filter({ hasText: 'A planilha deve ter até 500 linhas de pagamento.' }),
  ).toBeVisible()
  await usarExemplo(page)
  await expect(indicador(page, 'Total de linhas')).toHaveText('12')
})
