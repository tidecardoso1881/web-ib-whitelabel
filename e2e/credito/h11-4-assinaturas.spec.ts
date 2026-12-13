import type { Page } from '@playwright/test'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

async function confirmarSenha(page: Page, titulo: string) {
  const senha = page.getByRole('dialog', { name: titulo })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  await tecla.focus()
  for (let i = 0; i < 6; i++) await page.keyboard.press('Enter')
  await senha.getByRole('button', { name: 'Confirmar', exact: true }).click()
}

test.describe('H11.4 Assinaturas do contrato', () => {
  test('H11.4-a respeita a ordem dos representantes e libera após todas as assinaturas', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await entrarDireto(page, '/banco/credito/simulacao/capital-de-giro')
    await page.getByRole('textbox', { name: 'Valor do crédito' }).fill('2500')
    await page.getByRole('button', { name: 'Contratar', exact: true }).click()
    await page.getByRole('checkbox', { name: 'Li e aceito' }).check()
    await page.getByRole('button', { name: 'Confirmar contratação', exact: true }).click()
    await confirmarSenha(page, 'Confirmar contratação de crédito')
    await page.getByRole('link', { name: 'Ver assinaturas' }).click()

    const ordem = page.getByRole('region', { name: 'Ordem de assinatura' })
    const representante = ordem.getByRole('listitem').first()
    const proximo = ordem.getByRole('listitem').nth(1)
    await expect(representante).toContainText('1. Marina Duarte')
    await expect(representante.getByText('Pendente', { exact: true })).toBeVisible()
    await expect(proximo).toContainText('2. Caio Serra de Melo')
    await expect(proximo.getByText('Pendente', { exact: true })).toBeVisible()
    const simular = proximo.getByRole('button', { name: 'Simular assinatura' })
    await expect(simular).toBeDisabled()
    await semRolagemLateral(page)
    // O avatar da Topbar tem um achado conhecido no teste de regressão E03.
    const avatar = await page
      .getByRole('button', { name: 'Menu de Marina Duarte' })
      .getAttribute('id')
    const violacoes = await violacoesDeAcessibilidade(page)
    expect(
      violacoes.filter(
        (v) => !(v.startsWith('label-content-name-mismatch:') && v.endsWith(` -> #${avatar}`)),
      ),
    ).toEqual([])

    await representante.getByRole('button', { name: 'Assinar', exact: true }).click()
    await confirmarSenha(page, 'Confirmar assinatura de crédito')
    await expect(representante.getByText('Assinado', { exact: true })).toBeVisible()
    await expect(simular).toBeEnabled()
    const liberacao = page.getByRole('status').filter({ hasText: 'Crédito liberado' })
    await expect(liberacao).toHaveCount(0)
    await simular.click()
    await expect(proximo.getByText('Assinado', { exact: true })).toBeVisible()
    await expect(liberacao).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Comprovante de contratação' })).toBeVisible()
  })
})
