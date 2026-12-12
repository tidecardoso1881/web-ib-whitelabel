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
 * H12.5 Segurança: trocar senha, dispositivos, token e histórico de acessos.
 * Critérios em gestao-projeto/produto/epicos. Dados fictícios do usuário demo:
 * 2 dispositivos (este computador e um tablet), token ativo e 10 acessos.
 */

const URL = '/banco/conta/seguranca'

async function senha(page: Page) {
  const dialogo = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = dialogo.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await dialogo.getByRole('button', { name: 'Confirmar' }).click()
}

const secao = (page: Page, nome: string) => page.getByRole('region', { name: nome })

async function preencherSenhas(page: Page, confirmacao = '48271950') {
  await page.getByLabel('Senha atual', { exact: true }).fill('123456')
  await page.getByLabel('Nova senha', { exact: true }).fill('48271950')
  await page.getByLabel('Confirmar nova senha', { exact: true }).fill(confirmacao)
}

test.describe('H12.5 Segurança', () => {
  test('H12.5-a as regras da nova senha são marcadas em tempo real e a confirmação diferente dá erro', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('heading', { level: 1, name: 'Segurança' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText(
      'Minha conta',
    )
    const regras = page.getByRole('list', { name: 'Regras da nova senha' })
    await expect(regras.getByRole('listitem')).toHaveCount(5)

    await page.getByLabel('Senha atual', { exact: true }).fill('123456')
    const nova = page.getByLabel('Nova senha', { exact: true })
    await nova.fill('12345678')
    await expect(regras.getByRole('listitem').filter({ hasText: '8 dígitos' })).toContainText(
      'atendida',
    )
    await expect(regras.getByRole('listitem').filter({ hasText: 'Sem sequência' })).toContainText(
      'pendente',
    )
    await nova.fill('48271950')
    for (const r of await regras.getByRole('listitem').all())
      await expect(r).toContainText('atendida')

    await page.getByLabel('Confirmar nova senha', { exact: true }).fill('48271951')
    await page.getByRole('button', { name: 'Trocar senha' }).click()
    const confirmacao = page.getByLabel('Confirmar nova senha', { exact: true })
    await expect(confirmacao).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText('A confirmação é diferente da nova senha.')).toBeVisible()
    await expect(confirmacao).toBeFocused()
    await semRolagemLateral(page)
  })

  test('H12.5-b com senha válida, senha eletrônica e token, vejo o aviso de sucesso', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await preencherSenhas(page)
    await page.getByRole('button', { name: 'Trocar senha' }).click()
    await senha(page)
    await digitarToken(page, '123456')
    await expect(page.getByText('Senha eletrônica alterada').first()).toBeVisible()
    await expect(page.getByLabel('Senha atual', { exact: true })).toHaveValue('')
  })

  test('H12.5-b o token recusado não troca a senha', async ({ page }) => {
    await entrarDireto(page, URL)
    await preencherSenhas(page)
    await page.getByRole('button', { name: 'Trocar senha' }).click()
    await senha(page)
    const token = await digitarToken(page, '000000')
    await expect(token.getByText(/Token inválido/)).toBeVisible()
    await expect(page.getByText('Senha eletrônica alterada')).toHaveCount(0)
  })

  test('H12.5-c lista os dispositivos; remover outro pede confirmação e este não tem botão', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    const tabela = page.getByRole('table', { name: 'Dispositivos com acesso à conta' })
    const atual = tabela.getByRole('row', { name: /Computador do escritório/ })
    await expect(atual).toContainText('Este computador')
    await expect(atual).toContainText('Chrome')
    await expect(atual).toContainText('São Paulo, SP')
    await expect(atual.getByRole('button', { name: /Remover/ })).toHaveCount(0)

    await tabela.getByRole('button', { name: 'Remover Tablet do escritório' }).click()
    const confirmacao = page.getByRole('alertdialog', { name: 'Remover este dispositivo?' })
    await confirmacao.getByRole('button', { name: 'Não, voltar' }).click()
    await expect(tabela.getByText('Tablet do escritório')).toBeVisible()

    await tabela.getByRole('button', { name: 'Remover Tablet do escritório' }).click()
    await confirmacao.getByRole('button', { name: 'Sim, remover' }).click()
    await expect(tabela.getByText('Tablet do escritório')).toHaveCount(0)
    await expect(tabela.getByText('Computador do escritório')).toBeVisible()
  })

  test('H12.5-d mostra o token, bloqueia com confirmação e ativa um novo; 000000 dá erro', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    const token = secao(page, 'Token')
    await expect(token.getByText('Ativo')).toBeVisible()
    await expect(token.getByText('•••• 2612')).toBeVisible()

    await token.getByRole('button', { name: 'Bloquear token' }).click()
    await page
      .getByRole('alertdialog', { name: 'Bloquear o token?' })
      .getByRole('button', { name: 'Sim, bloquear' })
      .click()
    await expect(token.getByText('Bloqueado')).toBeVisible()

    await token.getByRole('button', { name: 'Ativar novo token' }).click()
    const passos = page.getByRole('dialog', { name: 'Ativar novo token' })
    await expect(passos.getByText('Passo 1 de 2')).toBeVisible()
    await passos.getByRole('button', { name: 'Continuar' }).click()
    await expect(passos.getByText('Passo 2 de 2')).toBeVisible()
    await expect(passos.getByText('Código de exemplo: 482916')).toBeVisible()

    const campo = passos.getByLabel('Código do novo token')
    await campo.fill('000000')
    await passos.getByRole('button', { name: 'Ativar token' }).click()
    await expect(passos.getByText('Código inválido ou expirado.')).toBeVisible()

    await campo.fill('482916')
    await passos.getByRole('button', { name: 'Ativar token' }).click()
    await expect(passos).toHaveCount(0)
    await expect(token.getByText('Ativo')).toBeVisible()
    await expect(token.getByText('•••• 2916')).toBeVisible()
  })

  test('H12.5-e o histórico mostra os últimos 10 acessos', async ({ page }) => {
    await entrarDireto(page, URL)
    const tabela = page.getByRole('table', { name: 'Últimos acessos à conta' })
    await expect(tabela.getByRole('row')).toHaveCount(11) // cabeçalho + 10
    for (const nome of ['Data', 'Hora', 'Dispositivo', 'Resultado'])
      await expect(tabela.getByRole('columnheader', { name: new RegExp(nome) })).toBeVisible()
    await expect(tabela.getByText('Permitido').first()).toBeVisible()
    await expect(tabela.getByText('Negado')).toHaveCount(1)
  })

  test('H12.5 a tela não tem violação de acessibilidade nem rolagem lateral', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('table', { name: 'Últimos acessos à conta' })).toBeVisible()
    // 'label-content-name-mismatch': achado antigo do botão do avatar, fora desta tela.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await semRolagemLateral(page)
  })
})
