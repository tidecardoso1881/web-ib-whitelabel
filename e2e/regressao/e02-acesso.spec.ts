import {
  CPF_DEMO,
  digitarToken,
  entrarDireto,
  entrarPelaTela,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

// Regressão do E2 Acesso: gestao-projeto/produto/epicos/E02-acesso.md
test.describe('E2 Acesso', () => {
  test('H2.1-a/d login com o logo da marca e a dica de CPF de exemplo', async ({ page }) => {
    await page.goto('/entrar')
    await expect(page.getByRole('heading', { name: 'Acesse sua conta' })).toBeVisible()
    await expect(page.getByRole('main').getByRole('img').first()).toBeVisible()
    await expect(page.getByText(CPF_DEMO)).toBeVisible()
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
  })

  test('H2.1-c CPF inválido mostra "CPF inválido" e não avança', async ({ page }) => {
    await page.goto('/entrar')
    await page.getByLabel('CPF').fill('123.456.789-00')
    await page.getByLabel('CPF').blur()
    await expect(page.getByText('CPF inválido')).toBeVisible()
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('H2.1-b, H2.2-a/b/c CPF, senha, token errado e certo levam à escolha da conta', async ({
    page,
  }) => {
    await page.goto('/entrar')
    await page.getByLabel('CPF').fill(CPF_DEMO)
    await page.getByRole('button', { name: 'Entrar' }).click()
    const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
    for (let i = 0; i < 6; i++)
      await senha
        .getByRole('button', { name: /^\d ou \d$/ })
        .first()
        .click()
    await senha.getByRole('button', { name: 'Confirmar' }).click()
    const token = await digitarToken(page, '000000')
    await expect(token.getByText(/Token inválido ou expirado/)).toBeVisible()
    await expect(token.getByText(/aplicativo/).first()).toBeVisible()
    await token.getByRole('textbox', { name: 'Número 1 de 6' }).click()
    await page.keyboard.press('ControlOrMeta+a')
    await digitarToken(page, '123456')
    await expect(page.getByRole('heading', { name: 'Escolha a conta' })).toBeVisible()
  })

  test('H2.1-e no tablet em pé o login fica legível e sem rolagem lateral', async ({
    page,
    dispositivo,
  }) => {
    test.skip(dispositivo !== 'tablet', 'critério só de tablet')
    await page.goto('/entrar')
    await expect(page.getByRole('heading', { name: 'Acesse sua conta' })).toBeInViewport()
    await semRolagemLateral(page)
  })

  test('H2.3-a/b/c lista as 3 contas, entra na escolhida e troca sem sair', async ({
    page,
    dispositivo,
  }) => {
    await entrarPelaTela(page, 'nova-rota')
    // O topo mostra a conta escolhida (no tablet, dentro de "Dados da conta").
    if (dispositivo === 'tablet') await page.getByRole('button', { name: 'Dados da conta' }).click()
    await expect(
      page.getByText('Nova Rota Logística S.A.', { exact: true }).filter({ visible: true }),
    ).toHaveCount(1)
    await page.keyboard.press('Escape')

    await page.getByRole('button', { name: /^Menu de / }).click()
    await page.getByRole('menuitem', { name: 'Trocar de conta' }).click()
    await expect(page.getByRole('heading', { name: 'Escolha a conta' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Conta \d/ })).toHaveCount(3)
    await expect(page.getByRole('button', { name: /Nova Rota/ })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  test('H2.4-a/b esqueci a senha em 3 passos termina em "Senha alterada"', async ({ page }) => {
    await page.goto('/entrar')
    await page.getByRole('link', { name: 'Esqueci a senha' }).click()
    const recuperacao = page.getByRole('form', { name: 'Esqueci a senha' })
    await recuperacao.getByLabel('CPF').fill(CPF_DEMO)
    await recuperacao.getByRole('button', { name: 'Continuar' }).click()
    await recuperacao.getByLabel(/Código/).fill('123456')
    await recuperacao.getByRole('button', { name: 'Continuar' }).click()
    await recuperacao.getByLabel('Nova senha', { exact: true }).fill('246810')
    await recuperacao.getByLabel('Repita a nova senha').fill('246810')
    await recuperacao.getByRole('button', { name: 'Alterar senha' }).click()
    await expect(page.getByRole('heading', { name: 'Senha alterada' })).toBeVisible()
  })

  test('H2.5-a/b sair volta ao login, e o botão Voltar não reabre o banco', async ({ page }) => {
    await entrarDireto(page)
    // Navega dentro do banco para existir uma página do portal no histórico.
    await page
      .getByRole('navigation', { name: 'Menu principal' })
      .getByRole('button', { name: 'Extrato' })
      .click()
    await expect(page).toHaveURL(/\/banco\/extrato$/)
    await page.getByRole('button', { name: /^Menu de / }).click()
    await page.getByRole('menuitem', { name: 'Encerrar sessão' }).click()
    await page
      .getByRole('alertdialog', { name: 'Deseja encerrar a sessão?' })
      .getByRole('button', { name: 'Encerrar sessão' })
      .click()
    await expect(page.getByRole('heading', { name: 'Acesse sua conta' })).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Acesse sua conta' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Menu principal' })).toHaveCount(0)
    await page.goto('/banco')
    await expect(page.getByRole('heading', { name: 'Acesse sua conta' })).toBeVisible()
  })
})
