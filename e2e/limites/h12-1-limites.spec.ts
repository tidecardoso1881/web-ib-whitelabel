import type { Page } from '@playwright/test'
import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

/**
 * H12.1 Limites: ver e ajustar limites por tipo e horário.
 * Dados fictícios da conta Atlas: Pix de pessoa jurídica tem total de R$ 50.000,00
 * (usado R$ 21.829,00, disponível R$ 28.171,00) e máximo do pacote de R$ 100.000,00.
 */

const URL = '/banco/limites'

async function senha(page: Page) {
  const dialogo = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = dialogo.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await dialogo.getByRole('button', { name: 'Confirmar' }).click()
}

const tipo = (page: Page, nome: string) => page.getByRole('region', { name: nome, exact: true })

/** "centavos" são os dígitos digitados: 6000000 vira R$ 60.000,00. */
async function ajustar(page: Page, nome: string, centavos: string) {
  await tipo(page, nome)
    .getByRole('button', { name: `Ajustar limite de ${nome}` })
    .click()
  const painel = page.getByRole('dialog', { name: `Ajustar limite de ${nome}` })
  const campo = painel.getByRole('textbox', { name: 'Novo limite diurno' })
  await campo.fill('')
  await campo.pressSequentially(centavos)
  await painel.getByRole('button', { name: 'Continuar' }).click()
  await senha(page)
  await digitarToken(page, '123456')
}

test.describe('H12.1 Limites', () => {
  test('H12.1-a mostra por tipo o total, usado e disponível, diurno e noturno, com barra de uso', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('heading', { level: 1, name: 'Limites' })).toBeVisible()
    const trilha = page.getByRole('navigation', { name: 'Você está em' })
    await expect(trilha.getByRole('link', { name: 'Início' })).toHaveAttribute('href', '/banco')
    await expect(trilha.locator('[aria-current=page]')).toHaveText('Limites')
    await expect(page.getByRole('radio', { name: 'Pessoa jurídica' })).toBeChecked()
    for (const nome of ['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras']) {
      const cartao = tipo(page, nome)
      await expect(cartao).toBeVisible()
      await expect(cartao.getByRole('heading', { name: 'Diurno' })).toBeVisible()
      await expect(cartao.getByRole('heading', { name: 'Noturno' })).toBeVisible()
      await expect(cartao.getByText('Total')).toHaveCount(2)
      await expect(cartao.getByText('Usado', { exact: true })).toHaveCount(2)
      await expect(cartao.getByText('Disponível', { exact: true })).toHaveCount(2)
      await expect(cartao.getByText('% usado')).toHaveCount(2)
    }
    const pix = tipo(page, 'Pix')
    await expect(pix.getByText('R$ 50.000,00')).toBeVisible()
    await expect(pix.getByText('R$ 21.829,00')).toBeVisible()
    await expect(pix.getByText('R$ 28.171,00')).toBeVisible()
    await expect(pix.getByText('44% usado')).toBeVisible()
    await expect(pix.getByText('Máximo do pacote:')).toContainText('R$ 100.000,00')
    // Uma pessoa por vez.
    await page.getByRole('radio', { name: 'Pessoa física' }).click()
    await expect(pix.getByText('R$ 25.000,00')).toBeVisible()
    // O usado e o disponível da pessoa jurídica saem de cena (o máximo do pacote de Pessoa física também é R$ 50.000,00).
    await expect(pix.getByText('R$ 21.829,00')).toHaveCount(0)
    await expect(pix.getByText('R$ 28.171,00')).toHaveCount(0)
  })

  test('H12.1-a a tela não rola para o lado e não tem falha de acessibilidade', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await expect(tipo(page, 'Pix')).toBeVisible()
    await semRolagemLateral(page)
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H12.1-b ajusta o limite com token e o novo valor aparece na tela e na Home', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await ajustar(page, 'Pix', '6000000')
    await expect(page.getByText('Limite de Pix atualizado').first()).toBeVisible()
    await expect(tipo(page, 'Pix').getByText('R$ 60.000,00')).toBeVisible()
    // A Home lê o mesmo serviço: o card Limites mostra o novo total de Pix.
    await page.getByRole('navigation', { name: 'Você está em' }).getByRole('link').click()
    await expect(page).toHaveURL(/\/banco$/)
    // O card da Home mostra o disponível: 28.171 + (60.000 - 50.000) = 38.171.
    await expect(page.getByText('R$ 38.171,00').first()).toBeVisible()
  })

  test('H12.1-c pedido acima do máximo vai para análise e o limite não muda', async ({ page }) => {
    await entrarDireto(page, URL)
    await ajustar(page, 'Pix', '15000000')
    await expect(page.getByText('Pedido de aumento enviado para análise').first()).toBeVisible()
    const pix = tipo(page, 'Pix')
    await expect(pix.getByText('Em análise', { exact: true })).toBeVisible()
    await expect(pix.getByText('Pedido de aumento em análise:')).toContainText('R$ 150.000,00')
    await expect(pix.getByText('R$ 50.000,00')).toBeVisible()
  })

  test('H12.1-d mostra as faixas e muda o início do noturno com aviso de sucesso', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    const horarios = page.getByRole('region', { name: 'Horários' })
    await expect(horarios.getByText('6h às 18h59')).toBeVisible()
    await expect(horarios.getByText('19h às 5h59')).toBeVisible()
    await expect(horarios.getByRole('radio', { name: '19h' })).toBeChecked()
    for (const hora of ['20h', '21h', '22h']) {
      await expect(horarios.getByRole('radio', { name: hora })).toBeVisible()
    }
    await horarios.getByRole('radio', { name: '21h' }).click()
    await expect(page.getByText('Noturno passa a começar às 21h').first()).toBeVisible()
    await expect(horarios.getByText('6h às 20h59')).toBeVisible()
    await expect(horarios.getByText('21h às 5h59')).toBeVisible()
  })

  test('H12.1-d2 o início do noturno novo aparece igual em Limites, Home e Pix', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    const horarios = page.getByRole('region', { name: 'Horários' })
    await horarios.getByRole('radio', { name: '21h' }).click()
    await expect(horarios.getByText('6h às 20h59')).toBeVisible()
    await expect(horarios.getByText('21h às 5h59')).toBeVisible()

    // Pix: o card de limites mostra a faixa diurna configurada.
    await page.goto('/banco/pix')
    await expect(page.getByText('Horário diurno | 6h às 20h59')).toBeVisible()

    // Home: o subtítulo do card de Limites mostra o mesmo período.
    await page.goto('/banco')
    await expect(page.getByRole('region', { name: /^Limites/ })).toContainText('6h às 20h59')
  })

  test('H12.1-e ocultar valores esconde todos os valores', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(tipo(page, 'Pix').getByText('R$ 50.000,00')).toBeVisible()
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(page.getByRole('main').getByText(/R\$\s?\d/)).toHaveCount(0)
    await expect(tipo(page, 'Pix').getByLabel('Valor oculto').first()).toBeVisible()
  })

  test('H12.1 erro do serviço mostra o aviso padrão com "Tentar de novo"', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ib:servicos-falha', 'limites'))
    await entrarDireto(page, URL)
    await expect(page.getByText('Não foi possível carregar os dados')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  })

  test('H12.1 recurso bloqueado mostra "Disponível na versão completa"', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('ib:recursos-config', '{"versao":1,"bloqueados":["limites"]}'),
    )
    await entrarDireto(page, URL)
    await expect(page.getByText('Disponível na versão completa')).toBeVisible()
  })
})
