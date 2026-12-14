import { entrarDireto, expect, test } from '../support/fixtures'

const caminho = '/banco/aprovacoes'
const descricaoTed = 'Compra de matéria-prima'
const descricaoTef = 'Repasse entre contas'
const tabelaPendencias = 'Pendências de aprovação'

test.describe('H9.4 Decisão em lote', () => {
  test('H9.4-a mostra quantidade e valor ao selecionar por linha e selecionar tudo', async ({
    page,
  }) => {
    await entrarDireto(page, caminho)
    const painel = page.getByRole('tabpanel', { name: 'Transferências e pagamentos' })
    await painel.getByRole('checkbox', { name: `Selecionar ${descricaoTed}` }).check()
    await painel.getByRole('checkbox', { name: `Selecionar ${descricaoTef}` }).check()
    await expect(painel.getByText('2 selecionados')).toBeVisible()
    await expect(painel.getByText(/Total selecionado R\$\s?64\.400,00/)).toBeVisible()
    await expect(painel.getByRole('button', { name: 'Aprovar selecionados' })).toBeEnabled()
    await expect(painel.getByRole('button', { name: 'Reprovar selecionados' })).toBeEnabled()

    const selecionarTudo = painel.getByRole('checkbox', { name: 'Selecionar tudo' })
    await selecionarTudo.check()
    await expect(painel.getByText('6 selecionados')).toBeVisible()
    await expect(painel.getByText(/Total selecionado R\$\s?180\.120,00/)).toBeVisible()
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(painel.getByText(/Total selecionado R\$ •••/)).toBeVisible()
    await selecionarTudo.uncheck()
    await expect(painel.getByRole('button', { name: 'Aprovar selecionados' })).toHaveCount(0)
  })

  test('H9.4-b aprova duas pendências com senha e registra ambas no Extrato', async ({ page }) => {
    await entrarDireto(page, caminho)
    await page.getByRole('checkbox', { name: `Selecionar ${descricaoTed}` }).check()
    await page.getByRole('checkbox', { name: `Selecionar ${descricaoTef}` }).check()
    await page.getByRole('button', { name: 'Aprovar selecionados' }).click()
    const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
    const confirmar = senha.getByRole('button', { name: 'Confirmar' })
    await expect(confirmar).toBeDisabled()
    const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
    for (let i = 0; i < 6; i++) await tecla.click()
    await confirmar.click()
    await expect(page.getByText('2 pendências aprovadas')).toBeVisible()
    const tabela = page.getByRole('table', { name: tabelaPendencias })
    await expect(tabela.getByText(descricaoTed)).toHaveCount(0)
    await expect(tabela.getByText(descricaoTef)).toHaveCount(0)

    await page.goto('/banco/extrato')
    await expect(page.getByRole('row').filter({ hasText: descricaoTed })).toContainText(
      /54\.600,00/,
    )
    await expect(page.getByRole('row').filter({ hasText: descricaoTef })).toContainText(/9\.800,00/)
  })

  test('H9.4-b reprova duas pendências com o mesmo motivo obrigatório', async ({ page }) => {
    await entrarDireto(page, caminho)
    const saldo = page.getByRole('banner').getByText(/^R\$\s?[\d.,]+$/)
    await expect(saldo).toBeVisible()
    const saldoAntes = await saldo.innerText()
    await page.getByRole('checkbox', { name: `Selecionar ${descricaoTed}` }).check()
    await page.getByRole('checkbox', { name: `Selecionar ${descricaoTef}` }).check()
    await page.getByRole('button', { name: 'Reprovar selecionados' }).click()
    const dialogo = page.getByRole('dialog', { name: 'Motivo da reprovação' })
    const confirmar = dialogo.getByRole('button', { name: 'Confirmar reprovação' })
    await confirmar.click()
    await expect(dialogo.getByText('Informe o motivo da reprovação.')).toBeVisible()
    const motivo = 'As duas operações precisam de revisão.'
    await dialogo.getByRole('textbox', { name: 'Motivo' }).fill(motivo)
    await confirmar.click()

    await expect(page.getByText('2 pendências reprovadas')).toBeVisible()
    const tabela = page.getByRole('table', { name: tabelaPendencias })
    await expect(tabela.getByText(descricaoTed)).toHaveCount(0)
    await expect(tabela.getByText(descricaoTef)).toHaveCount(0)
    await expect(saldo).toHaveText(saldoAntes)

    await page.getByRole('tab', { name: 'Histórico' }).click()
    const historico = page.getByRole('tabpanel', { name: 'Histórico' })
    await expect(historico.getByRole('row').filter({ hasText: descricaoTed })).toContainText(motivo)
    await expect(historico.getByRole('row').filter({ hasText: descricaoTef })).toContainText(motivo)
  })
})
