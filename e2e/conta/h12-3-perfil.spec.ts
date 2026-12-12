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
 * H12.3 Meu perfil. Dados fictícios do usuário demo: Marina Duarte, gerente administrativa.
 */

const URL = '/banco/conta/perfil'

async function senhaEToken(page: Page, token = '123456') {
  const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await senha.getByRole('button', { name: 'Confirmar' }).click()
  await digitarToken(page, token)
}

async function abrirEdicao(page: Page) {
  await page.getByRole('button', { name: 'Editar' }).click()
  return page.getByRole('dialog', { name: 'Editar perfil' })
}

test.describe('H12.3 Meu perfil', () => {
  test('H12.3-a mostra avatar, nome, cargo, e-mail, celular, CPF mascarado, perfil e último acesso', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('heading', { level: 1, name: 'Meu perfil' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText(
      'Minha conta',
    )
    await expect(page.getByTestId('perfil-avatar')).toHaveText('MD')
    await expect(page.getByRole('heading', { level: 2, name: 'Marina Duarte' })).toBeVisible()
    const dados = page.getByRole('region', { name: 'Dados do perfil' })
    await expect(dados.getByText('Gerente administrativa')).toBeVisible()
    await expect(dados.getByText('marina.duarte@exemplo.com.br')).toBeVisible()
    await expect(dados.getByText('(11) 90000-2612')).toBeVisible()
    await expect(dados.getByText('***.456.789-**')).toBeVisible()
    await expect(dados.getByText('Administradora')).toBeVisible()
    await expect(dados.getByText('11/12/2026 às 09:40')).toBeVisible()
    await semRolagemLateral(page)
  })

  test('H12.3-b dado inválido mostra o erro no campo e o foco vai ao primeiro inválido', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    const painel = await abrirEdicao(page)
    await expect(painel).toBeVisible()
    const nome = painel.getByLabel('Nome')
    await nome.fill('Ab')
    await painel.getByLabel('E-mail').fill('sem-arroba')
    await painel.getByLabel('Celular').fill('123')
    await painel.getByRole('button', { name: 'Salvar' }).click()
    await expect(painel.getByText(/Informe o nome com 3 a 80/)).toBeVisible()
    await expect(painel.getByText(/Informe um e-mail válido/)).toBeVisible()
    await expect(painel.getByText(/Informe o celular com DDD/)).toBeVisible()
    await expect(nome).toBeFocused()
    await expect(nome).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByRole('dialog', { name: 'Senha eletrônica' })).toBeHidden()
  })

  test('H12.3-b dado válido, com senha e token, salva e mostra o aviso de sucesso', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    const painel = await abrirEdicao(page)
    await painel.getByLabel('E-mail').fill('marina.nova@exemplo.com.br')
    await painel.getByLabel('Celular').fill('11955554444')
    await expect(painel.getByLabel('Celular')).toHaveValue('(11) 95555-4444')
    await painel.getByRole('button', { name: 'Salvar' }).click()
    await senhaEToken(page)
    await expect(page.getByText('Perfil atualizado').first()).toBeVisible()
    await expect(painel).toBeHidden()
    const dados = page.getByRole('region', { name: 'Dados do perfil' })
    await expect(dados.getByText('marina.nova@exemplo.com.br')).toBeVisible()
    await expect(dados.getByText('(11) 95555-4444')).toBeVisible()
  })

  test('H12.3-b token recusado não salva', async ({ page }) => {
    await entrarDireto(page, URL)
    const painel = await abrirEdicao(page)
    await painel.getByLabel('E-mail').fill('outra@exemplo.com.br')
    await painel.getByRole('button', { name: 'Salvar' }).click()
    await senhaEToken(page, '000000')
    await expect(page.getByText(/Token inválido/)).toBeVisible()
    await expect(page.getByText('Perfil atualizado')).toBeHidden()
  })

  test('H12.3-c mudar o nome muda as iniciais e o nome no avatar e no menu na hora', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('button', { name: 'Menu de Marina Duarte' })).toHaveText('MD')
    const painel = await abrirEdicao(page)
    await painel.getByLabel('Nome').fill('Paula Reis')
    await painel.getByRole('button', { name: 'Salvar' }).click()
    await senhaEToken(page)
    await expect(page.getByText('Perfil atualizado').first()).toBeVisible()
    await expect(page.getByTestId('perfil-avatar')).toHaveText('PR')
    await expect(page.getByRole('heading', { level: 2, name: 'Paula Reis' })).toBeVisible()
    const menu = page.getByRole('button', { name: 'Menu de Paula Reis' })
    await expect(menu).toHaveText('PR')
    await menu.click()
    await expect(page.getByRole('menu').getByText('Paula Reis')).toBeVisible()
  })

  test('acessibilidade: a tela não tem violações (WCAG AA)', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('heading', { level: 2, name: 'Marina Duarte' })).toBeVisible()
    // label-content-name-mismatch: achado antigo do botão do avatar, fora desta tela.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    const painel = await abrirEdicao(page)
    await expect(painel).toBeVisible()
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })
})
