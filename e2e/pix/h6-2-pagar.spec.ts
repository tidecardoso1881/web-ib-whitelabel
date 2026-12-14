import type { Page } from '@playwright/test'
import {
  digitarToken,
  entrarDireto,
  expect,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

// H6.2 Pagar com Pix (gestao-projeto/produto/epicos/E06-pix.md). Conta Atlas:
// saldo R$ 248.930,15 e limite Pix PJ disponível R$ 28.171,00 (src/demo).
const PAGAR = '/banco/pix/pagar'

/**
 * Copia e cola fictícios, montados com buildBrCode (src/features/pix/lib/brcode.ts), como o
 * Cobrar monta: Loja Exemplo Ltda, Curitiba, R$ 87,50; e Feira Exemplo, Recife, sem valor.
 */
const codigoComValor =
  '00020126360014br.gov.bcb.pix011412345678000195520400005303986540587.505802BR5917Loja Exemplo Ltda6008Curitiba62090505PED42630408A6'
const codigoSemValor =
  '00020126430014br.gov.bcb.pix0121vendas@exemplo.com.br5204000053039865802BR5913Feira Exemplo6006Recife62070503***6304DF48'

const campo = (page: Page, nome: string) => page.getByRole('textbox', { name: nome, exact: true })
const continuar = (page: Page) => page.getByRole('button', { name: 'Continuar' }).click()

async function senha(page: Page) {
  const dialogo = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = dialogo.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await dialogo.getByRole('button', { name: 'Confirmar' }).click()
}

/** Lê o número de "N Pix enviados" (ou agendados) no Resumo da tela inicial. */
async function contagemNaInicial(page: Page, tipo: 'enviados' | 'agendados') {
  await page.goto('/banco/pix')
  const linha = page
    .getByRole('region', { name: 'Resumo das transações' })
    .getByText(new RegExp(`^\\d+ Pix ${tipo}$`))
  await expect(linha).toBeVisible()
  return Number((await linha.textContent())?.split(' ')[0])
}

test.describe('H6.2 Pagar com Pix', () => {
  test('H6.2-a chave reconhecida sozinha mostra quem recebe; inválida mostra o erro', async ({
    page,
  }) => {
    await entrarDireto(page, PAGAR)
    await expect(page.getByRole('heading', { level: 1, name: 'Pagar com Pix' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText('Pix')

    const chave = campo(page, 'Chave Pix')
    const casos = [
      ['financeiro@exemplo.com.br', 'E-mail'],
      ['123.456.789-09', 'CPF'],
      ['12.345.678/0001-95', 'CNPJ'],
      ['(11) 98765-4321', 'Celular'],
      ['7d9f3c2a-41b8-4e0f-9a6d-2c5e8b1f0a99', 'Aleatória'],
    ] as const
    const quemRecebe = page.getByRole('region', { name: /Quem recebe/ })
    for (const [valor, tipo] of casos) {
      await chave.fill(valor)
      await expect(page.getByText(`Chave do tipo ${tipo}`)).toBeVisible()
      await expect(quemRecebe.getByText('Para')).toBeVisible()
      await expect(quemRecebe.getByText('CPF/CNPJ')).toBeVisible()
    }
    // CPF de terceiro aparece mascarado.
    await chave.fill('123.456.789-09')
    await expect(quemRecebe.getByText('***.456.789-**')).toBeVisible()

    await chave.fill('isto não é chave')
    await chave.blur()
    await expect(page.getByText('Chave Pix inválida')).toBeVisible()
    await expect(quemRecebe).toHaveCount(0)
  })

  test('H6.2-b agência e conta: campos vazios e CPF/CNPJ inválido mostram o erro no campo', async ({
    page,
  }) => {
    await entrarDireto(page, `${PAGAR}?modo=agencia`)
    await expect(page.getByRole('radio', { name: 'Agência e conta' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await campo(page, 'Valor').fill('1000')
    await continuar(page)
    for (const erro of [
      'Escolha o banco.',
      'Informe a agência com 4 números.',
      'Informe a conta com o dígito.',
      'Informe o nome ou a razão social.',
      'Informe o CPF ou CNPJ.',
    ])
      await expect(page.getByText(erro)).toBeVisible()

    await page.getByRole('combobox', { name: 'Banco' }).click()
    await page.getByRole('option', { name: '341 - Banco Atlântico' }).click()
    await campo(page, 'Agência').fill('1234')
    await campo(page, 'Conta com dígito').fill('567890')
    await expect(campo(page, 'Conta com dígito')).toHaveValue('56789-0')
    await campo(page, 'Nome ou razão social').fill('Oficina Exemplo')
    await campo(page, 'CPF ou CNPJ').fill('111.111.111-11')
    await continuar(page)
    await expect(page.getByText('CPF ou CNPJ inválido.')).toBeVisible()

    await campo(page, 'CPF ou CNPJ').fill('123.456.789-09')
    await continuar(page)
    const revisao = page.getByRole('region', { name: 'Confira o Pix' })
    await expect(revisao).toBeVisible()
    await expect(revisao.getByText('Oficina Exemplo')).toBeVisible()
    await expect(revisao.getByText('1234 / 56789-0')).toBeVisible()
  })

  test('H6.2-c copia e cola mostra quem recebe, cidade e valor fixo; inválido mostra o erro', async ({
    page,
  }) => {
    await entrarDireto(page, `${PAGAR}?modo=copia-e-cola`)
    const codigo = campo(page, 'Código Pix copia e cola')

    await codigo.fill('00020126codigo-quebrado')
    await expect(page.getByText('Código Pix inválido')).toBeVisible()

    await codigo.fill(codigoComValor)
    const quemRecebe = page.getByRole('region', { name: /Quem recebe/ })
    await expect(quemRecebe.getByText('Loja Exemplo Ltda')).toBeVisible()
    await expect(quemRecebe.getByText('Curitiba')).toBeVisible()
    await expect(quemRecebe.getByText(/R\$\s?87,50/)).toBeVisible()
    await expect(page.getByText('O valor vem do código e não pode ser mudado.')).toBeVisible()
    await expect(campo(page, 'Valor')).toHaveCount(0)

    await codigo.fill(codigoSemValor)
    await expect(quemRecebe.getByText('Sem valor definido')).toBeVisible()
    await expect(campo(page, 'Valor')).toBeVisible()
  })

  test('H6.2-d valor zero, acima do saldo ou do limite é recusado com o motivo', async ({
    page,
  }) => {
    await entrarDireto(page, PAGAR)
    await campo(page, 'Chave Pix').fill('financeiro@exemplo.com.br')
    const valor = campo(page, 'Valor')

    await continuar(page)
    await expect(page.getByText('Digite um valor maior que zero.')).toBeVisible()

    await valor.fill('30000000') // R$ 300.000,00 > saldo
    await expect(valor).toHaveValue('300.000,00')
    await continuar(page)
    await expect(page.getByText('Valor acima do saldo disponível.')).toBeVisible()

    await valor.fill('3000000') // R$ 30.000,00 > limite de R$ 28.171,00
    await continuar(page)
    await expect(page.getByText('Valor acima do limite Pix disponível agora.')).toBeVisible()

    await valor.fill('15000')
    await page.getByRole('textbox', { name: 'Mensagem (opcional)' }).fill('Pedido 77')
    await continuar(page)
    await expect(page.getByRole('region', { name: 'Confira o Pix' })).toBeVisible()
  })

  test('H6.2-e confirma com senha e token; token recusado deixa tentar de novo; comprovante e tela inicial', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/pix')
    const antes = await contagemNaInicial(page, 'enviados')

    await page.goto(PAGAR)
    await campo(page, 'Chave Pix').fill('financeiro@exemplo.com.br')
    await campo(page, 'Valor').fill('15000')
    await continuar(page)
    await page.getByRole('button', { name: 'Confirmar Pix' }).click()
    await senha(page)
    const token = await digitarToken(page, '000000')
    await expect(token.getByText(/Token inválido/)).toBeVisible()
    await token.getByRole('textbox', { name: 'Número 1 de 6' }).click()
    await page.keyboard.type('123456')
    await token.getByRole('button', { name: 'Autenticar' }).click()

    const comprovante = page.getByRole('region', { name: 'Pix enviado' })
    await expect(comprovante).toBeVisible()
    await expect(comprovante.getByText(/R\$\s?150,00/)).toBeVisible()
    for (const linha of ['Para', 'Chave Pix', 'Data e hora', 'Identificador'])
      await expect(comprovante.getByText(linha, { exact: true })).toBeVisible()
    await expect(comprovante.getByRole('button', { name: /Copiar identificador/ })).toBeVisible()

    expect(await contagemNaInicial(page, 'enviados')).toBe(antes + 1)
  })

  test('H6.2-f quem chega por um contato já encontra o contato preenchido', async ({ page }) => {
    await entrarDireto(page, '/banco/pix')
    await page.getByRole('link', { name: /Enviar Pix para Bella Vista Tecnologia/ }).click()
    await expect(page).toHaveURL(/\/banco\/pix\/pagar\?contato=/)
    await expect(campo(page, 'Chave Pix')).toHaveValue('financeiro@bellavista.exemplo.com.br')
    await expect(
      page.getByRole('region', { name: /Quem recebe/ }).getByText('Bella Vista Tecnologia'),
    ).toBeVisible()

    // Contato sem chave: abre em agência e conta, já preenchido.
    await page.goto(`${PAGAR}?contato=c8`)
    await expect(page.getByRole('radio', { name: 'Agência e conta' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await expect(campo(page, 'Nome ou razão social')).toHaveValue('Novo Horizonte Transportes')
    await expect(campo(page, 'Agência')).toHaveValue('6724')
  })

  test('H6.2-g data futura vira agendamento e aparece nos agendados', async ({ page }) => {
    await entrarDireto(page, '/banco/pix')
    const antes = await contagemNaInicial(page, 'agendados')

    await page.goto(PAGAR)
    await campo(page, 'Chave Pix').fill('financeiro@exemplo.com.br')
    await campo(page, 'Valor').fill('250000') // acima do limite de agora, mas é agendado
    await page.getByRole('radio', { name: 'Agendar para outra data' }).click()

    // "Hoje" no fuso do navegador do teste (São Paulo), não no da máquina que roda o teste:
    // entre 21h e meia-noite de Brasília a data UTC já é o dia seguinte.
    const hoje = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
    const dia = (d: Date) =>
      `${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}`
    await campo(page, 'Data do envio').fill(dia(hoje))
    await continuar(page)
    await expect(page.getByText('Escolha uma data a partir de amanhã.')).toBeVisible()

    const futura = new Date(hoje)
    futura.setDate(futura.getDate() + 5)
    await campo(page, 'Data do envio').fill(dia(futura))
    await continuar(page)
    await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
    await senha(page)
    await digitarToken(page, '123456')

    const comprovante = page.getByRole('region', { name: 'Pix agendado' })
    await expect(comprovante).toBeVisible()
    await expect(comprovante.getByText(futura.toLocaleDateString('pt-BR'))).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ver Pix agendados' })).toBeVisible()

    expect(await contagemNaInicial(page, 'agendados')).toBe(antes + 1)
  })

  test('acessibilidade da tela Pagar com Pix', async ({ page }) => {
    await entrarDireto(page, PAGAR)
    await campo(page, 'Chave Pix').fill('financeiro@exemplo.com.br')
    await expect(page.getByRole('region', { name: /Quem recebe/ })).toBeVisible()
    // Problema conhecido do portal, reportado pelo QA (12/12): o avatar mostra "MD" mas se
    // chama "Menu de Marina Duarte" (WCAG 2.5.3). Tirar daqui quando for corrigido.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })
})
