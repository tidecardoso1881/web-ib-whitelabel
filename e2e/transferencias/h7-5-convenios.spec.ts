import type { Page } from '@playwright/test'
import { gerarCodigoConvenio } from '../../src/features/transferencias/pagar/comum/codigoPagamento'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const caminho = '/banco/transferencias/pagar/convenios'
// Sábado 12/12/2026: os exemplos vencem em 21/12 (Energia), 17/12 (Água), 26/12 (DAS) e 09/12 (Telefonia).
const agora = '2026-12-12T15:00:00Z'
const campo = 'Código de barras do convênio'

/** Convênio de Energia (segmento 3) com vencimento e valor à escolha. */
const convenio = (vencimento: string, valor: number, identificacao = '777', segmento = 3) =>
  gerarCodigoConvenio(segmento as 3, vencimento, valor, identificacao)

async function abrir(page: Page, conta: 'atlas' | 'atelie-verde' = 'atlas') {
  await page.clock.setFixedTime(new Date(agora))
  await entrarDireto(page, caminho, conta)
  await expect(page.getByRole('textbox', { name: campo })).toBeVisible()
}

async function continuar(page: Page) {
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
}

async function lerConvenio(page: Page, codigo: string) {
  await page.getByRole('textbox', { name: campo }).fill(codigo)
  await continuar(page)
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
  await page.getByRole('button', { name: 'Usar convênio de exemplo' }).click()
  await page.getByRole('button', { name: new RegExp(trecho) }).click()
}

async function preencherDarf(
  page: Page,
  dados: { receita: string; periodo: string; cnpj: string; valor: string },
) {
  await page.getByRole('radio', { name: /Preencher DARF/ }).click()
  await page.getByRole('textbox', { name: 'Código da receita' }).fill(dados.receita)
  await page.getByRole('textbox', { name: 'Período de apuração' }).fill(dados.periodo)
  await page.getByRole('textbox', { name: 'CNPJ' }).fill(dados.cnpj)
  await page.getByRole('textbox', { name: 'Valor principal' }).fill(dados.valor)
}

test.describe('H7.5 Pagar contas e tributos', () => {
  test('H7.5-a lê o convênio de 48 números e mostra a empresa, o valor e o vencimento', async ({
    page,
  }) => {
    await abrir(page)
    const entrada = page.getByRole('textbox', { name: campo })
    const codigo = convenio('2026-12-30', 1126.4)
    await entrada.fill(codigo)
    await expect(entrada).toHaveValue(/^\d{12} \d{12} \d{12} \d{12}$/)
    // Colar com pontos e traços também vale.
    await entrada.fill(`${codigo.slice(0, 12)}-${codigo.slice(12)}`)
    await continuar(page)
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText('Energia Exemplo S.A.', { exact: true })).toBeVisible()
    await expect(revisao.getByText('Energia', { exact: true })).toBeVisible()
    await expect(revisao.getByText('30/12/2026', { exact: true })).toBeVisible()
    await expect(revisao.getByText(/R\$\s*1\.126,40/).first()).toBeVisible()
    await expect(revisao.getByText(/^\d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$/)).toBeVisible()
  })

  test('H7.5-a mostra erro claro ao sair do campo com dígito errado ou código incompleto', async ({
    page,
  }) => {
    await abrir(page)
    const entrada = page.getByRole('textbox', { name: campo })
    const codigo = convenio('2026-12-30', 1126.4)
    await entrada.fill(codigo.slice(0, 30))
    await entrada.blur()
    await expect(entrada).toHaveAttribute('aria-invalid', 'true')
    await expect(entrada).toHaveAccessibleDescription(/faltam 18/)
    const errado = codigo.slice(0, 47) + ((Number(codigo[47]) + 1) % 10)
    await entrada.fill(errado)
    await entrada.blur()
    await expect(entrada).toHaveAccessibleDescription(/dígito verificador não confere/)
    await continuar(page)
    await expect(entrada).toBeFocused()
    await expect(page.getByRole('region', { name: 'Revisão do pagamento' })).toHaveCount(0)
    await entrada.fill(codigo)
    await expect(entrada).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('H7.5-a os convênios de exemplo preenchem o campo e leem o documento', async ({ page }) => {
    await abrir(page)
    await page.getByRole('button', { name: 'Usar convênio de exemplo' }).click()
    const exemplos = page.getByRole('list', { name: 'Convênios de exemplo' })
    await expect(exemplos.getByRole('listitem')).toHaveCount(4)
    for (const nome of ['Energia', 'Água', 'DAS', 'Telefonia']) {
      await expect(exemplos.getByRole('button', { name: new RegExp(nome) })).toBeVisible()
    }
    await exemplos.getByRole('button', { name: /Água Exemplo/ }).click()
    const entrada = page.getByRole('textbox', { name: campo })
    await expect(entrada).toHaveValue(/^\d{12} \d{12} \d{12} \d{12}$/)
    await expect(entrada).toBeFocused()
    await continuar(page)
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText('Água Exemplo S.A.', { exact: true })).toBeVisible()
    await expect(revisao.getByText('17/12/2026', { exact: true })).toBeVisible()
    await expect(revisao.getByText(/R\$\s*318,75/).first()).toBeVisible()
  })

  test('H7.5-a paga hoje com token, abre o comprovante e baixa o saldo', async ({ page }) => {
    await abrir(page)
    await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()
    await escolherExemplo(page, 'Energia Exemplo')
    await continuar(page)
    await expect(page.getByRole('radio', { name: 'Pagar hoje' })).toBeChecked()
    await confirmarComToken(page)
    await expect(page.getByText(/Pagamento realizado/)).toBeVisible()
    await page.getByRole('link', { name: 'Ver comprovante' }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
    await expect(page.getByText('Energia Exemplo S.A.', { exact: true })).toBeVisible()
    await expect(page.getByText('Concluída', { exact: true }).first()).toBeVisible()
    await page.goto('/banco')
    await expect(page.getByRole('banner').getByText('R$ 247.803,75')).toBeVisible()
  })

  test('H7.5-a agenda o pagamento até o vencimento e registra como futuro', async ({ page }) => {
    await abrir(page)
    await escolherExemplo(page, 'Energia Exemplo')
    await continuar(page)
    await page.getByRole('radio', { name: 'Agendar', exact: true }).click()
    const data = page.getByRole('textbox', { name: 'Data do pagamento' })
    await data.fill('22122026')
    await page.getByRole('button', { name: 'Confirmar pagamento' }).click()
    await expect(data).toHaveAttribute('aria-invalid', 'true')
    await expect(data).toHaveAccessibleDescription(/Escolha uma data entre/)
    await data.fill('18122026')
    await confirmarComToken(page)
    await expect(page.getByText(/Pagamento agendado/)).toBeVisible()
    await page.getByRole('link', { name: 'Ver comprovante' }).click()
    await expect(page.getByText('Agendada', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('18/12/2026', { exact: true })).toBeVisible()
  })

  test('H7.5-a convênio vencido mostra multa e juros e só permite pagar hoje', async ({ page }) => {
    await abrir(page)
    await escolherExemplo(page, 'Telefonia Exemplo')
    await continuar(page)
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText(/Vencido há 3 dia/)).toBeVisible()
    await expect(revisao.getByText('Multa', { exact: true })).toBeVisible()
    await expect(revisao.getByText('Juros', { exact: true })).toBeVisible()
    await expect(revisao.getByText('Total a pagar', { exact: true })).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Agendar', exact: true })).toBeDisabled()
  })

  test('H7.5-a convênio acima da alçada vai para Aprovações sem mudar o saldo', async ({
    page,
  }) => {
    await abrir(page)
    await lerConvenio(page, convenio('2026-12-30', 60000, '901', 5))
    await confirmarComToken(page)
    await expect(page.getByText('Enviado para aprovação')).toBeVisible()
    await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()
    await page.goto('/banco/aprovacoes')
    const lista = page.getByRole('table', { name: 'Pendências de aprovação' })
    await expect(lista.getByRole('row').filter({ hasText: 'Pagamento de DAS' })).toContainText(
      /R\$\s?60\.000,00/,
    )
  })

  test('H7.5-a saldo insuficiente mostra o alerta e não lança nada', async ({ page }) => {
    // O saldo da Ateliê Verde (R$ 18.204,60) é menor que o convênio, que fica abaixo da alçada.
    await abrir(page, 'atelie-verde')
    await lerConvenio(page, convenio('2026-12-30', 30000, '902'))
    await confirmarComToken(page)
    await expect(page.getByText('Não foi possível concluir o pagamento')).toBeVisible()
    await expect(page.getByText(/Saldo insuficiente/)).toBeVisible()
    await expect(page.getByText(/Pagamento realizado/)).toHaveCount(0)
  })

  test('H7.5-a "Voltar e corrigir" devolve o código e o foco ao campo', async ({ page }) => {
    await abrir(page)
    await escolherExemplo(page, 'Energia Exemplo')
    await continuar(page)
    await page.getByRole('button', { name: 'Voltar e corrigir' }).click()
    const entrada = page.getByRole('textbox', { name: campo })
    await expect(entrada).toBeVisible()
    await expect(entrada).toHaveValue(/^\d{12} \d{12} \d{12} \d{12}$/)
    await expect(entrada).toBeFocused()
  })

  test('H7.5-b valida receita, período, CNPJ e valor do DARF e foca o primeiro erro', async ({
    page,
  }) => {
    await abrir(page)
    await page.getByRole('radio', { name: /Preencher DARF/ }).click()
    await continuar(page)
    const receita = page.getByRole('textbox', { name: 'Código da receita' })
    await expect(receita).toHaveAttribute('aria-invalid', 'true')
    await expect(receita).toHaveAccessibleDescription(/4 números/)
    await expect(receita).toBeFocused()
    const periodo = page.getByRole('textbox', { name: 'Período de apuração' })
    await expect(periodo).toHaveAccessibleDescription(/mm\/aaaa/)
    const valor = page.getByRole('textbox', { name: 'Valor principal' })
    await expect(valor).toHaveAccessibleDescription(/maior que zero/)
    const cnpj = page.getByRole('textbox', { name: 'CNPJ' })
    await cnpj.fill('11222333000180')
    await expect(cnpj).toHaveValue('11.222.333/0001-80')
    await cnpj.blur()
    await expect(cnpj).toHaveAccessibleDescription(/Confira o CNPJ/)
    await periodo.fill('1326')
    await expect(periodo).toHaveValue('13/26')
    await periodo.blur()
    await expect(periodo).toHaveAttribute('aria-invalid', 'true')
    await cnpj.fill('11222333000181')
    await expect(cnpj).toHaveValue('11.222.333/0001-81')
    await expect(cnpj).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('H7.5-b paga o DARF sem código de barras com token e comprovante', async ({ page }) => {
    await abrir(page)
    await preencherDarf(page, {
      receita: '6106',
      periodo: '112026',
      cnpj: '11222333000181',
      valor: '150000',
    })
    await expect(page.getByRole('textbox', { name: 'Período de apuração' })).toHaveValue('11/2026')
    await expect(page.getByRole('textbox', { name: 'Valor principal' })).toHaveValue(/1\.500,00/)
    await continuar(page)
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText(/DARF 6106/)).toBeVisible()
    await expect(revisao.getByText('20/12/2026', { exact: true })).toBeVisible()
    await expect(revisao.getByText(/R\$\s*1\.500,00/).first()).toBeVisible()
    await expect(revisao.getByText('Multa', { exact: true })).toHaveCount(0)
    await confirmarComToken(page)
    await expect(page.getByText(/Pagamento realizado/)).toBeVisible()
    await page.getByRole('link', { name: 'Ver comprovante' }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
    await page.goto('/banco')
    await expect(page.getByRole('banner').getByText('R$ 247.430,15')).toBeVisible()
  })

  test('H7.5-b DARF de período vencido calcula multa e juros', async ({ page }) => {
    await abrir(page)
    await preencherDarf(page, {
      receita: '2089',
      periodo: '102026',
      cnpj: '11222333000181',
      valor: '100000',
    })
    await continuar(page)
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText(/Vencido há 22 dia/)).toBeVisible()
    await expect(revisao.getByText('Multa', { exact: true })).toBeVisible()
    await expect(revisao.getByText('Juros', { exact: true })).toBeVisible()
    await expect(revisao.getByText('20/11/2026', { exact: true })).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Agendar', exact: true })).toBeDisabled()
    await page.getByRole('button', { name: 'Voltar e corrigir' }).click()
    await expect(page.getByRole('textbox', { name: 'Código da receita' })).toBeFocused()
    await expect(page.getByRole('textbox', { name: 'Código da receita' })).toHaveValue('2089')
  })

  test('H7.5 "Ocultar valores" esconde os valores do convênio e do DARF', async ({ page }) => {
    await abrir(page)
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await page.getByRole('button', { name: 'Usar convênio de exemplo' }).click()
    const exemplos = page.getByRole('list', { name: 'Convênios de exemplo' })
    await expect(exemplos.getByText('R$ •••', { exact: true })).toHaveCount(4)
    await exemplos.getByRole('button', { name: /Energia Exemplo/ }).click()
    await continuar(page)
    const revisao = page.getByRole('region', { name: 'Revisão do pagamento' })
    await expect(revisao.getByText('R$ •••', { exact: true })).toHaveCount(2)
    await expect(revisao.getByText(/1\.126,40/)).toHaveCount(0)
    await page.getByRole('button', { name: 'Voltar e corrigir' }).click()
    await preencherDarf(page, {
      receita: '6106',
      periodo: '112026',
      cnpj: '11222333000181',
      valor: '150000',
    })
    await continuar(page)
    await expect(revisao.getByText('R$ •••', { exact: true })).toHaveCount(2)
    await expect(revisao.getByText(/1\.500,00/)).toHaveCount(0)
  })

  test('H7.5 as duas formas de pagar têm rótulos, contraste e largura adequados', async ({
    page,
  }) => {
    await abrir(page)
    await page.getByRole('button', { name: 'Usar convênio de exemplo' }).click()
    await semRolagemLateral(page)
    // O avatar da moldura tem um defeito registrado no E3 (WCAG 2.5.3).
    const ignorar = ['label-content-name-mismatch']
    // Sem o mouse em cima de um botão: o hover do botão ghost no tema Claro tem contraste baixo (componente).
    await page.mouse.move(0, 0)
    expect(await violacoesDeAcessibilidade(page, ignorar)).toEqual([])
    await page.getByRole('textbox', { name: campo }).fill('123')
    await page.getByRole('textbox', { name: campo }).blur()
    // Com erro na tela vale a mesma exceção de contraste do texto de erro (Field, tema Claro).
    await page.mouse.move(0, 0)
    expect(await violacoesDeAcessibilidade(page, [...ignorar, 'color-contrast'])).toEqual([])
    await page.getByRole('radio', { name: /Preencher DARF/ }).click()
    await continuar(page)
    await semRolagemLateral(page)
    // O texto de erro dos campos (text-danger do componente Field) tem contraste baixo no tema Claro:
    // defeito do componente compartilhado, registrado na Entrega do P04; aqui só este passo ignora o contraste.
    await page.mouse.move(0, 0)
    expect(await violacoesDeAcessibilidade(page, [...ignorar, 'color-contrast'])).toEqual([])
    await preencherDarf(page, {
      receita: '2089',
      periodo: '102026',
      cnpj: '11222333000181',
      valor: '100000',
    })
    await continuar(page)
    await semRolagemLateral(page)
    // Sem o mouse em cima de um botão: o hover do botão ghost no tema Claro tem contraste baixo (componente).
    await page.mouse.move(0, 0)
    expect(await violacoesDeAcessibilidade(page, ignorar)).toEqual([])
  })

  test('P04b-a a entrada de Pagar vai para a primeira aba liberada', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('ib:recursos-config', '{"versao":1,"bloqueados":["pagar.boleto"]}'),
    )
    await entrarDireto(page, '/banco/transferencias/pagar')
    await expect(page).toHaveURL(/\/banco\/transferencias\/pagar\/convenios$/)
    await expect(page.getByRole('textbox', { name: campo })).toBeVisible()
    await expect(page.getByText('Disponível na versão completa')).toHaveCount(0)
    await expect(page.getByRole('tab', { name: 'Contas e tributos' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Boleto' })).toHaveCount(0)
  })

  test('P04b-a com o boleto liberado a entrada continua indo para o boleto', async ({ page }) => {
    await entrarDireto(page, '/banco/transferencias/pagar')
    await expect(page).toHaveURL(/\/banco\/transferencias\/pagar\/boleto$/)
    await expect(page.getByRole('tab', { name: 'Boleto' })).toBeVisible()
  })

  test('P04b-a com as duas abas bloqueadas, mostra a tela bloqueada', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem(
        'ib:recursos-config',
        '{"versao":1,"bloqueados":["pagar.boleto","pagar.convenios"]}',
      ),
    )
    await entrarDireto(page, '/banco/transferencias/pagar')
    await expect(page.getByText('Disponível na versão completa')).toBeVisible()
  })
})
