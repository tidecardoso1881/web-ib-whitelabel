import type { Page } from '@playwright/test'
import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

/**
 * H12.7 Notificações. Critérios em gestao-projeto/produto/epicos. Dados fictícios do usuário
 * demo: 6 notificações, 3 não lidas (Pagamento aguarda aprovação, Pix recebido, Novo acesso
 * à conta).
 */

const URL = '/banco/conta/notificacoes'

const lista = (page: Page) => page.getByRole('list', { name: 'Notificações' })
const sino = (page: Page, n: number) =>
  page.getByRole('button', { name: `Notificações, ${n} ${n === 1 ? 'nova' : 'novas'}` })

test.describe('H12.7 Notificações', () => {
  test('H12.7-a o sino mostra o contador, abre as mais recentes e leva a todas as notificações', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco')
    await sino(page, 3).click()
    const painel = page.getByRole('dialog', { name: 'Notificações novas' })
    await expect(painel).toBeVisible()
    await expect(painel.getByText('Pagamento aguarda aprovação')).toBeVisible()
    await expect(painel.getByText('Pix recebido')).toBeVisible()
    await expect(painel.getByText('Novo acesso à conta')).toBeVisible()
    await painel.getByRole('button', { name: 'Ver todas as notificações' }).click()
    await expect(page).toHaveURL(/\/banco\/conta\/notificacoes$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Notificações' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText(
      'Minha conta',
    )
    await expect(lista(page).getByRole('listitem')).toHaveCount(6)
  })

  test('H12.7-b filtrar por Todas, Não lidas ou tipo muda a lista', async ({ page }) => {
    await entrarDireto(page, URL)
    const itens = lista(page).getByRole('listitem')
    await expect(itens).toHaveCount(6)
    await page.getByRole('radio', { name: 'Não lidas' }).click()
    await expect(itens).toHaveCount(3)
    await expect(lista(page).getByText('Nova', { exact: true })).toHaveCount(3)
    await page.getByRole('radio', { name: 'Transações' }).click()
    await expect(itens).toHaveCount(2)
    await expect(lista(page)).toContainText('Pix recebido')
    await page.getByRole('radio', { name: 'Segurança' }).click()
    await expect(itens).toHaveCount(1)
    await expect(lista(page)).toContainText('Novo acesso à conta')
    await page.getByRole('radio', { name: 'Aprovações' }).click()
    await expect(itens).toHaveCount(1)
    await expect(lista(page)).toContainText('Pagamento aguarda aprovação')
    await page.getByRole('radio', { name: 'Avisos' }).click()
    await expect(itens).toHaveCount(2)
    await page.getByRole('radio', { name: 'Todas' }).click()
    await expect(itens).toHaveCount(6)
  })

  test('H12.7-c marcar como lida, uma ou todas, diminui o contador do sino na hora', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await expect(sino(page, 3)).toBeVisible()
    await page.getByRole('button', { name: 'Marcar como lida: Pix recebido' }).click()
    await expect(sino(page, 2)).toBeVisible()
    await page.getByRole('checkbox', { name: 'Selecionar tudo' }).click()
    await page.getByRole('button', { name: 'Marcar como lidas' }).click()
    await expect(page.getByRole('button', { name: 'Notificações, nenhuma nova' })).toBeVisible()
    await expect(lista(page).getByText('Nova', { exact: true })).toHaveCount(0)
  })

  test('H12.7-d limpar pede confirmação, tira as selecionadas e mostra o estado vazio', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await page.getByRole('checkbox', { name: 'Selecionar: Feriado bancário' }).click()
    await page.getByRole('button', { name: 'Limpar' }).click()
    const confirmacao = page.getByRole('alertdialog', {
      name: 'Limpar a notificação selecionada?',
    })
    await confirmacao.getByRole('button', { name: 'Não, voltar' }).click()
    await expect(lista(page).getByRole('listitem')).toHaveCount(6)

    await page.getByRole('button', { name: 'Limpar' }).click()
    await page
      .getByRole('alertdialog', { name: 'Limpar a notificação selecionada?' })
      .getByRole('button', { name: 'Sim, limpar' })
      .click()
    await expect(lista(page).getByRole('listitem')).toHaveCount(5)
    await expect(lista(page)).not.toContainText('Feriado bancário')

    await page.getByRole('checkbox', { name: 'Selecionar tudo' }).click()
    await page.getByRole('button', { name: 'Limpar' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Sim, limpar' }).click()
    await expect(page.getByText('Você não tem notificações')).toBeVisible()
    await expect(lista(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Notificações, nenhuma nova' })).toBeVisible()
  })

  test('H12.7-e "Abrir" leva à tela certa de cada notificação', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('button', { name: 'Abrir: Feriado bancário' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Abrir: Pix recebido' }).click()
    await expect(page).toHaveURL(/\/banco\/extrato$/)

    await page.goto(URL)
    await page.getByRole('button', { name: 'Abrir: Novo acesso à conta' }).click()
    await expect(page).toHaveURL(/\/banco\/conta\/seguranca$/)

    await page.goto(URL)
    await page.getByRole('button', { name: 'Abrir: Pagamento aguarda aprovação' }).click()
    await expect(page).toHaveURL(/\/banco\/aprovacoes$/)
  })

  test('H12.7 a tela não tem violações de acessibilidade', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(lista(page).getByRole('listitem')).toHaveCount(6)
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })
})
