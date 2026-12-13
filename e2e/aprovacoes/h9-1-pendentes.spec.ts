import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const caminho = '/banco/aprovacoes'
const descricaoTed = 'Compra de matéria-prima'
const contraparteTed = 'Fiação Estrela do Campo'
const descricaoTef = 'Repasse entre contas'
const tabelaPendencias = 'Pendências de aprovação'
const valorTed = /R\$\s?54\.600,00/
const saldoEmReais = /^R\$\s?[\d.,]+$/

test.describe('H9.1 Pendências de transferências e pagamentos', () => {
  test('H9.1-a os cartões mostram quantidade e valor e filtram as pendências por tipo', async ({
    page,
  }) => {
    await entrarDireto(page, caminho)
    const filtros = page.getByRole('group', { name: 'Filtrar pendências por tipo' })
    const tabela = page.getByRole('table', { name: tabelaPendencias })
    const cartoes = [
      ['TED', /54\.600,00/],
      ['TEF', /9\.800,00/],
      ['Boleto', /7\.420,00/],
      ['Pix', /8\.300,00/],
      ['Lote', /70\.000,00/],
    ] as const
    for (const [tipo, valor] of cartoes) {
      const cartao = filtros.getByRole('button', { name: new RegExp(`^${tipo} `) })
      await expect(cartao).toContainText('1 pendência')
      await expect(cartao).toContainText(valor)
    }
    for (const coluna of ['Tipo', 'Descrição', 'Valor', 'Criada por', 'Criada em', 'Ações']) {
      await expect(tabela.getByRole('columnheader', { name: coluna, exact: true })).toBeVisible()
    }
    const ted = filtros.getByRole('button', { name: /^TED / })
    await ted.click()
    await expect(ted).toHaveAttribute('aria-pressed', 'true')
    const linhaTed = tabela.getByRole('row').filter({ hasText: descricaoTed })
    await expect(linhaTed).toContainText(valorTed)
    await expect(linhaTed).toContainText('Rafaela Monte Claro')
    await expect(linhaTed).toContainText(/\d{2}\/\d{2}\/\d{4}/)
    const celulaTef = tabela.getByRole('cell', { name: descricaoTef, exact: true })
    await expect(celulaTef).toHaveCount(0)
    await ted.click()
    await expect(ted).toHaveAttribute('aria-pressed', 'false')
    await expect(celulaTef).toBeVisible()
  })

  test('H9.1-b o painel lateral mostra os dados da pendência', async ({ page }) => {
    await entrarDireto(page, caminho)
    const acao = page.getByRole('button', { name: `Detalhes de ${descricaoTed}` })
    await acao.click()
    const detalhe = page.getByRole('dialog', { name: 'Detalhes da pendência' })
    await expect(detalhe.getByRole('heading', { name: descricaoTed })).toBeVisible()
    await expect(detalhe.getByText(contraparteTed)).toBeVisible()
    await expect(detalhe.getByText(valorTed)).toBeVisible()
    await expect(detalhe.getByText('Rafaela Monte Claro')).toBeVisible()
    await expect(detalhe.getByText('Data da operação')).toBeVisible()
    await detalhe.press('Escape')
    await expect(detalhe).toHaveCount(0)
    await expect(acao).toBeFocused()
  })

  test('H9.1-c aprovar com token libera o comprovante e atualiza o Extrato e o saldo da Home', async ({
    page,
  }) => {
    await entrarDireto(page)
    const saldo = page.getByRole('banner').getByText(saldoEmReais)
    await expect(saldo).toBeVisible()
    const saldoAntes = Number((await saldo.innerText()).replace(/[^\d,]/g, '').replace(',', '.'))
    const saldoEsperado = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(saldoAntes - 54_600)

    await page.goto(caminho)
    await page.getByRole('button', { name: `Detalhes de ${descricaoTed}` }).click()
    await page
      .getByRole('dialog', { name: 'Detalhes da pendência' })
      .getByRole('button', { name: 'Aprovar', exact: true })
      .click()
    await digitarToken(page, '123456')
    const tabela = page.getByRole('table', { name: tabelaPendencias })
    await expect(tabela).toBeVisible()
    await expect(tabela.getByRole('cell', { name: descricaoTed, exact: true })).toHaveCount(0)
    await page.getByRole('link', { name: 'Ver comprovante' }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
    await expect(page.getByText(contraparteTed)).toBeVisible()
    await expect(page.getByText(valorTed)).toBeVisible()

    await page.goto('/banco/extrato')
    const lancamento = page.getByRole('row').filter({ hasText: descricaoTed })
    await expect(lancamento).toContainText(contraparteTed)
    await expect(lancamento).toContainText(/54\.600,00/)
    await page.goto('/banco')
    await expect(saldo).toHaveText(saldoEsperado)
  })

  test('H9.1-d reprovar exige motivo de até 140 caracteres e mantém o saldo', async ({ page }) => {
    await entrarDireto(page, caminho)
    const saldo = page.getByRole('banner').getByText(saldoEmReais)
    await expect(saldo).toBeVisible()
    const saldoAntes = await saldo.innerText()
    await page.getByRole('button', { name: `Detalhes de ${descricaoTed}` }).click()
    await page
      .getByRole('dialog', { name: 'Detalhes da pendência' })
      .getByRole('button', { name: 'Reprovar', exact: true })
      .click()
    const dialogo = page.getByRole('dialog', { name: 'Motivo da reprovação' })
    const motivo = dialogo.getByRole('textbox', { name: 'Motivo' })
    const confirmar = dialogo.getByRole('button', { name: 'Confirmar reprovação' })
    await confirmar.click()
    await expect(dialogo.getByText('Informe o motivo da reprovação.')).toBeVisible()
    await expect(motivo).toBeFocused()
    await motivo.pressSequentially('a'.repeat(141))
    await expect(motivo).toHaveValue('a'.repeat(140))
    await motivo.fill('Dados da compra precisam de revisão.')
    await confirmar.click()

    const tabela = page.getByRole('table', { name: tabelaPendencias })
    await expect(page.getByText('Pendência reprovada')).toBeVisible()
    await expect(tabela.getByRole('cell', { name: descricaoTed, exact: true })).toHaveCount(0)
    await expect(saldo).toHaveText(saldoAntes)
  })

  test('H9.1-e conta sem pendências mostra o estado vazio', async ({ page }) => {
    await entrarDireto(page, caminho, 'atelie-verde')
    await expect(page.getByText('Nada esperando a sua aprovação')).toBeVisible()
    await expect(page.getByRole('table', { name: tabelaPendencias })).toHaveCount(0)
  })

  test('Aprovações permite tentar novamente depois de uma falha de consulta', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ib:servicos-falha', 'aprovacoes'))
    await entrarDireto(page, caminho)
    await expect(page.getByRole('alert')).toContainText('Não foi possível carregar os dados')
    await page.evaluate(() => localStorage.removeItem('ib:servicos-falha'))
    await page.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(page.getByRole('table', { name: tabelaPendencias })).toBeVisible()
  })

  test('Aprovações oculta os valores e mantém a página acessível sem rolagem lateral', async ({
    page,
  }) => {
    await entrarDireto(page, caminho)
    const tabela = page.getByRole('table', { name: tabelaPendencias })
    await expect(tabela.getByText(valorTed)).toBeVisible()
    await semRolagemLateral(page)
    // O avatar da moldura tem um defeito registrado no E3 (WCAG 2.5.3).
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    const painel = page.getByRole('tabpanel', { name: 'Transferências e pagamentos' })
    await expect(painel.getByText(valorTed)).toHaveCount(0)
    await expect(painel.getByText('R$ •••', { exact: true })).toHaveCount(11)
    await page.getByRole('button', { name: `Detalhes de ${descricaoTed}` }).click()
    const detalhe = page.getByRole('dialog', { name: 'Detalhes da pendência' })
    await expect(detalhe.getByText('R$ •••', { exact: true })).toBeVisible()
  })
})
