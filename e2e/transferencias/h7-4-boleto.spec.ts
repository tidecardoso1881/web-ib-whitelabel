import type { Page } from '@playwright/test'
import {
  gerarCodigoConvenio,
  gerarLinhaBoleto,
} from '../../src/features/transferencias/pagar/comum/codigoPagamento'
import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const caminho = '/banco/transferencias/pagar/boleto'
const agora = '2026-12-12T15:00:00Z'
const campo = 'Linha digitável ou código de barras'
const beneficiario = 'Distribuidora Sol Nascente Exemplo'

/** Boleto do cedente 1001 (Distribuidora Sol Nascente Exemplo) com vencimento e valor à escolha. */
const boleto = (vencimento: string, valor: number, nossoNumero = '777') =>
  gerarLinhaBoleto(1001, nossoNumero, vencimento, valor)

async function abrir(page: Page, conta: 'atlas' | 'atelie-verde' = 'atlas') {
  await page.clock.setFixedTime(new Date(agora))
  await entrarDireto(page, caminho, conta)
  await expect(page.getByRole('textbox', { name: campo })).toBeVisible()
}

async function lerBoleto(page: Page, linha: string) {
  await page.getByRole('textbox', { name: campo }).fill(linha)
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Revisão do pagamento' })).toBeVisible()
}

async function confirmarComToken(page: Page) {
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click()
  const token = page.getByRole('dialog', { name: 'Confirme com o token' })
  await token.getByRole('textbox', { name: 'Número 1 de 6' }).click()
  await page.keyboard.type('123456')
  await token.getByRole('button', { name: 'Autenticar' }).click()
}

async function escolherExemplo(page: Page, trecho: string) {
  await page.getByRole('button', { name: 'Usar boleto de exemplo' }).click()
  await page.getByRole('button', { name: new RegExp(trecho) }).click()
}

test.describe('H7.4 Pagar boleto', () => {
  test('H7.4-a lê a linha digitável e mostra beneficiário, documento, vencimento, valor e total', async ({
    page,
  }) => {
    await abrir(page)
    const entrada = page.getByRole('textbox', { name: campo })
    const linha = boleto('2026-12-30', 1480)
    await entrada.fill(linha)
    await expect(entrada).toHaveValue(/^\d{5}\.\d{5} \d{5}\.\d{6} \d{5}\.\d{6} \d \d{14}$/)
    // Colar com espaços e pontos também vale.
    await entrada.fill(`${linha.slice(0, 20)} ${linha.slice(20)}`)
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText(beneficiario, { exact: true })).toBeVisible()
    await expect(revisao.getByText(/^\d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$/)).toBeVisible()
    await expect(revisao.getByText('30/12/2026', { exact: true })).toBeVisible()
    await expect(revisao.getByText(/R\$\s?1\.480,00/).first()).toBeVisible()
    await expect(revisao.getByText('Total a pagar', { exact: true })).toBeVisible()
    await expect(revisao.getByText('Multa', { exact: true })).toHaveCount(0)
  })

  test('H7.4-a lê o boleto ao sair do campo', async ({ page }) => {
    await abrir(page)
    await page.getByRole('textbox', { name: campo }).fill(boleto('2026-12-30', 1480))
    await page.getByRole('heading', { name: 'Pagar boleto' }).first().click()
    await expect(page.getByRole('region', { name: 'Revisão do pagamento' })).toBeVisible()
  })

  test('H7.4-b mostra o erro do serviço ligado ao campo e não avança', async ({ page }) => {
    await abrir(page)
    const entrada = page.getByRole('textbox', { name: campo })
    const linha = boleto('2026-12-30', 1480)
    const errada = `${linha.slice(0, 5)}${(Number(linha[5]) + 1) % 10}${linha.slice(6)}`
    await entrada.fill(errada)
    await entrada.blur()
    await expect(entrada).toHaveAttribute('aria-invalid', 'true')
    await expect(entrada).toHaveAccessibleDescription(
      /Confira a linha digitável: o dígito verificador não confere/,
    )
    await expect(page.getByRole('region', { name: 'Revisão do pagamento' })).toHaveCount(0)

    await entrada.fill(linha.slice(0, 20))
    await entrada.blur()
    await expect(entrada).toHaveAttribute('aria-invalid', 'true')
    await expect(entrada).toHaveAccessibleDescription(/faltam 27/)
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(entrada).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByRole('region', { name: 'Revisão do pagamento' })).toHaveCount(0)

    await entrada.fill(linha)
    await expect(entrada).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('H7.4-c pagar hoje debita o extrato, baixa o saldo e abre o comprovante', async ({
    page,
  }) => {
    await abrir(page)
    await lerBoleto(page, boleto('2026-12-30', 389.9, '801'))
    await page.getByRole('radio', { name: 'Pagar hoje' }).check()
    await confirmarComToken(page)
    await expect(page.getByText(/Pagamento realizado/)).toBeVisible()
    await expect(page.getByRole('banner').getByText('R$ 248.540,25')).toBeVisible()
    await page.getByRole('link', { name: 'Ver comprovante' }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Baixar comprovante' })).toBeVisible()

    await page.goto('/banco/extrato')
    const hoje = page.getByRole('table', { name: 'Movimentações de 12/12/2026' })
    const linha = hoje.getByRole('row').filter({ hasText: beneficiario })
    await expect(linha).toBeVisible()
    await expect(linha).toContainText(/-R\$\s?389,90/)
  })

  test('H7.4-c agendar até o vencimento cria lançamento futuro sem baixar o saldo', async ({
    page,
  }) => {
    await abrir(page)
    await lerBoleto(page, boleto('2026-12-30', 389.9, '802'))
    await page.getByRole('radio', { name: 'Agendar' }).check()
    const data = page.getByRole('textbox', { name: 'Data do pagamento' })
    await data.fill('31122026')
    await page.getByRole('button', { name: 'Confirmar pagamento' }).click()
    await expect(data).toHaveAttribute('aria-invalid', 'true')
    await data.fill('28122026')
    await confirmarComToken(page)
    await expect(page.getByText(/Pagamento agendado/)).toBeVisible()
    await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()
    await page.getByRole('link', { name: 'Ver comprovante' }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()

    await page.goto('/banco/extrato')
    const futuros = page.getByRole('region', { name: 'Futuros', exact: true })
    await expect(futuros.getByRole('row').filter({ hasText: beneficiario })).toBeVisible()
  })

  test('H7.4-d acima da alçada vai para Aprovações como Boleto e só lança depois de aprovado', async ({
    page,
  }) => {
    await abrir(page)
    await lerBoleto(page, boleto('2026-12-30', 60000, '803'))
    await confirmarComToken(page)
    await expect(page.getByText(/Enviado para aprovação/)).toBeVisible()
    await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()

    await page.goto('/banco/extrato')
    await expect(page.getByRole('heading', { name: 'Extrato' }).first()).toBeVisible()
    await expect(page.getByRole('row').filter({ hasText: beneficiario })).toHaveCount(0)

    await page.goto('/banco/aprovacoes')
    const lista = page.getByRole('table', { name: 'Pendências de aprovação' })
    const pendencia = lista.getByRole('row').filter({ hasText: 'Pagamento de boleto' })
    await expect(pendencia).toContainText('Boleto')
    await expect(pendencia).toContainText(/R\$\s?60\.000,00/)
    await page.getByRole('button', { name: 'Detalhes de Pagamento de boleto' }).click()
    const detalhe = page.getByRole('dialog', { name: 'Detalhes da pendência' })
    await detalhe.getByRole('button', { name: 'Aprovar', exact: true }).click()
    await digitarToken(page, '123456')
    await expect(page.getByText(/Pendência aprovada/).first()).toBeVisible()
    await expect(pendencia).toHaveCount(0)

    await page.goto('/banco/extrato')
    await expect(page.getByRole('row').filter({ hasText: beneficiario }).first()).toBeVisible()
  })

  test('H7.4-e saldo insuficiente mostra o alerta e não lança nada', async ({ page }) => {
    // O saldo da Ateliê Verde (R$ 18.204,60) é menor que o boleto, que fica abaixo da alçada.
    await abrir(page, 'atelie-verde')
    await lerBoleto(page, boleto('2026-12-30', 30000, '804'))
    await confirmarComToken(page)
    await expect(page.getByText(/Não foi possível concluir o pagamento/)).toBeVisible()
    await expect(page.getByText(/Saldo insuficiente/)).toBeVisible()
    await expect(page.getByText(/Pagamento realizado/)).toHaveCount(0)
    await page.goto('/banco/extrato')
    await expect(page.getByRole('heading', { name: 'Extrato' }).first()).toBeVisible()
    await expect(page.getByRole('row').filter({ hasText: beneficiario })).toHaveCount(0)
  })

  test('H7.4-f os boletos de exemplo preenchem o campo e leem o boleto', async ({ page }) => {
    await abrir(page)
    await page.getByRole('button', { name: 'Usar boleto de exemplo' }).click()
    const exemplos = page.getByRole('list', { name: 'Boletos de exemplo' })
    await expect(exemplos.getByRole('button')).toHaveCount(3)
    await page.getByRole('button', { name: /Clínica Bom Dia Exemplo/ }).click()
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText('Clínica Bom Dia Exemplo Ltda', { exact: true })).toBeVisible()
    await expect(revisao.getByText(/R\$\s?389,90/).first()).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Agendar' })).toBeEnabled()
  })

  test('H7.4-f o exemplo vencido mostra multa e juros e só permite pagar hoje', async ({
    page,
  }) => {
    await abrir(page)
    await escolherExemplo(page, 'vencido há 6 dias')
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText('Vencido há 6 dia(s)')).toBeVisible()
    await expect(revisao.getByText('Multa', { exact: true })).toBeVisible()
    await expect(revisao.getByText('Juros', { exact: true })).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Agendar' })).toBeDisabled()
    await expect(page.getByRole('radio', { name: 'Pagar hoje' })).toBeChecked()
  })

  test('H7.4 Ocultar valores esconde os valores do boleto', async ({ page }) => {
    await abrir(page)
    await escolherExemplo(page, 'Clínica Bom Dia Exemplo')
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText(/R\$\s?389,90/).first()).toBeVisible()
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(revisao.getByText(/389,90/)).toHaveCount(0)
    await expect(revisao.getByText('R$ •••', { exact: true }).first()).toBeVisible()
  })

  test('H7.4 Ocultar valores também vale para os boletos de exemplo', async ({ page }) => {
    await abrir(page)
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await page.getByRole('button', { name: 'Usar boleto de exemplo' }).click()
    const exemplos = page.getByRole('list', { name: 'Boletos de exemplo' })
    await expect(exemplos.getByText('R$ •••', { exact: true })).toHaveCount(3)
    await expect(exemplos.getByText(/389,90/)).toHaveCount(0)
  })

  test('H7.4 formulário e revisão não rolam para o lado e não têm violações de acessibilidade', async ({
    page,
  }) => {
    await abrir(page)
    await semRolagemLateral(page)
    // O avatar da moldura tem um defeito registrado no E3 (WCAG 2.5.3).
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await escolherExemplo(page, 'vencido há 6 dias')
    await expect(page.getByRole('region', { name: 'Revisão do pagamento' })).toBeVisible()
    await semRolagemLateral(page)
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('P04b-b código de convênio na aba Boleto mostra o erro com o link e não vai para a revisão', async ({
    page,
  }) => {
    await abrir(page)
    const entrada = page.getByRole('textbox', { name: campo })
    await entrada.fill(gerarCodigoConvenio(3, '2026-12-30', 312.4, '556677'))
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(entrada).toHaveAttribute('aria-invalid', 'true')
    await expect(entrada).toHaveAccessibleDescription(
      /Este código é de conta ou tributo: use a aba Contas e tributos/,
    )
    await expect(page.getByRole('region', { name: 'Revisão do pagamento' })).toHaveCount(0)
    await page.getByRole('link', { name: /Ir para Contas e tributos/ }).click()
    await expect(page).toHaveURL(/\/banco\/transferencias\/pagar\/convenios$/)
    await expect(page.getByRole('textbox', { name: 'Código de barras do convênio' })).toBeVisible()
  })

  test('P04b-b com Contas e tributos bloqueado, o erro continua e o link não aparece', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('ib:recursos-config', '{"versao":1,"bloqueados":["pagar.convenios"]}'),
    )
    await abrir(page)
    const entrada = page.getByRole('textbox', { name: campo })
    await entrada.fill(gerarCodigoConvenio(3, '2026-12-30', 312.4, '556677'))
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(entrada).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByRole('region', { name: 'Revisão do pagamento' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /Ir para Contas e tributos/ })).toHaveCount(0)
    await expect(page.getByRole('tab', { name: 'Contas e tributos' })).toHaveCount(0)
  })
})
