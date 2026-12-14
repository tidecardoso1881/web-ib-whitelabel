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
 * H12.2 Gestão de acessos. Dados fictícios da conta Atlas: Marina Duarte (administradora, é o
 * usuário logado), Rafael Mendes, Luciana Prado, Paulo Teixeira (bloqueado) e Helena Barros
 * (convite enviado).
 */

const URL = '/banco/conta/acessos'

async function confirmarComSenhaEToken(page: Page) {
  const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await senha.getByRole('button', { name: 'Confirmar' }).click()
  await digitarToken(page, '123456')
}

const tabelaUsuarios = (page: Page) => page.getByRole('table', { name: 'Usuários da conta' })

test.describe('H12.2 Gestão de acessos', () => {
  test('H12.2-a lista os usuários e filtra por busca e por status', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('heading', { level: 1, name: 'Gestão de acessos' })).toBeVisible()
    const tabela = tabelaUsuarios(page)
    for (const nome of ['Nome', 'E-mail', 'Perfil', 'Alçada', 'Status', 'Ações'])
      await expect(tabela.getByRole('columnheader', { name: new RegExp(nome) })).toBeVisible()
    await expect(tabela.getByRole('row', { name: /Rafael Mendes/ })).toBeVisible()
    await expect(tabela.getByRole('row', { name: /Helena Barros.*Convite enviado/ })).toBeVisible()
    await semRolagemLateral(page)

    await page.getByRole('searchbox', { name: /Buscar usuário/ }).fill('luciana')
    await expect(tabela.getByRole('row', { name: /Luciana Prado/ })).toBeVisible()
    await expect(tabela.getByRole('row', { name: /Rafael Mendes/ })).toHaveCount(0)
    await page.getByRole('searchbox', { name: /Buscar usuário/ }).fill('')

    await page.getByRole('combobox', { name: 'Status' }).click()
    await page.getByRole('option', { name: 'Bloqueado' }).click()
    await expect(tabela.getByRole('row', { name: /Paulo Teixeira/ })).toBeVisible()
    await expect(tabela.getByRole('row', { name: /Rafael Mendes/ })).toHaveCount(0)
  })

  test('H12.2-b cadastra um usuário com CPF válido e token, e ele entra como Convite enviado', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await page.getByRole('button', { name: 'Novo usuário' }).click()
    const painel = page.getByRole('dialog', { name: 'Novo usuário' })

    await painel.getByRole('button', { name: 'Enviar convite' }).click()
    await expect(painel.getByText('Informe o nome completo.')).toBeVisible()
    await expect(painel.getByRole('textbox', { name: 'Nome completo' })).toBeFocused()

    await painel.getByRole('textbox', { name: 'Nome completo' }).fill('Carla Nunes')
    await painel.getByRole('textbox', { name: 'CPF' }).fill('11111111111')
    await painel.getByRole('textbox', { name: 'E-mail' }).fill('carla.nunes@exemplo.com.br')
    await painel.getByRole('button', { name: 'Enviar convite' }).click()
    await expect(painel.getByText('Informe um CPF válido.')).toBeVisible()
    await expect(painel.getByRole('textbox', { name: 'CPF' })).toBeFocused()

    await painel.getByRole('textbox', { name: 'CPF' }).fill('52998224725')
    await painel.getByRole('combobox', { name: 'Perfil' }).click()
    await page.getByRole('option', { name: 'Operador' }).click()
    await painel.getByRole('textbox', { name: 'Alçada' }).fill('1500000')
    await painel.getByRole('button', { name: 'Enviar convite' }).click()
    await confirmarComSenhaEToken(page)

    const linha = tabelaUsuarios(page).getByRole('row', { name: /Carla Nunes/ })
    await expect(linha).toBeVisible()
    await expect(linha.getByText('Convite enviado')).toBeVisible()
    await expect(linha.getByText('Operador')).toBeVisible()
  })

  test('H12.2-c edita o perfil e bloqueia e desbloqueia, e a ação vai para o histórico', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await page.getByRole('button', { name: 'Editar Rafael Mendes' }).click()
    const painel = page.getByRole('dialog', { name: 'Editar usuário' })
    await painel.getByRole('combobox', { name: 'Perfil' }).click()
    await page.getByRole('option', { name: 'Operador' }).click()
    await painel.getByRole('button', { name: 'Salvar alterações' }).click()
    await expect(
      tabelaUsuarios(page).getByRole('row', { name: /Rafael Mendes.*Operador/ }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Bloquear Luciana Prado' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Sim, bloquear' }).click()
    await expect(
      tabelaUsuarios(page).getByRole('row', { name: /Luciana Prado.*Bloqueado/ }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Desbloquear Paulo Teixeira' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Sim, desbloquear' }).click()
    await expect(
      tabelaUsuarios(page).getByRole('row', { name: /Paulo Teixeira.*Ativo/ }),
    ).toBeVisible()

    await page.getByRole('tab', { name: 'Histórico' }).click()
    const historico = page.getByRole('table', { name: /Histórico de acessos/ })
    await expect(
      historico.getByRole('row', { name: /Bloqueou o usuário.*Luciana Prado/ }),
    ).toBeVisible()
    await expect(
      historico.getByRole('row', { name: /Desbloqueou o usuário.*Paulo Teixeira/ }),
    ).toBeVisible()
    await expect(historico.getByRole('row', { name: /Rafael Mendes/ }).first()).toBeVisible()
  })

  test('H12.2-d mostra a matriz de permissões por perfil, só leitura', async ({ page }) => {
    await entrarDireto(page, URL)
    await page.getByRole('tab', { name: 'Perfis' }).click()
    for (const perfil of ['Administrador', 'Aprovador', 'Operador', 'Consulta'])
      await expect(
        page.getByRole('table', { name: `Permissões do perfil ${perfil}` }),
      ).toBeVisible()
    const admin = page.getByRole('table', { name: 'Permissões do perfil Administrador' })
    for (const nome of ['Área', 'Consultar', 'Incluir', 'Aprovar', 'Administrar'])
      await expect(admin.getByRole('columnheader', { name: nome })).toBeVisible()
    await expect(admin.getByRole('row', { name: /Gestão de acessos.*Sim/ })).toBeVisible()
    const consulta = page.getByRole('table', { name: 'Permissões do perfil Consulta' })
    await expect(consulta.getByRole('row', { name: /Pix.*Sim.*Não.*Não.*Não/ })).toBeVisible()
    await expect(page.getByRole('checkbox')).toHaveCount(0)
    await semRolagemLateral(page)
  })

  test('H12.2-e mostra o histórico do mais recente para o mais antigo', async ({ page }) => {
    await entrarDireto(page, URL)
    await page.getByRole('tab', { name: 'Histórico' }).click()
    const linhas = page.getByRole('table', { name: /Histórico de acessos/ }).getByRole('row')
    await expect(linhas.nth(1)).toContainText('Convidou o usuário')
    await expect(linhas.nth(1)).toContainText('Helena Barros')
    await expect(linhas.nth(1)).toContainText('Marina Duarte')
    await expect(linhas.last()).toContainText('Luciana Prado')
  })

  test('H12.2-f o usuário logado não pode bloquear a si mesmo', async ({ page }) => {
    await entrarDireto(page, URL)
    const botao = tabelaUsuarios(page).getByRole('button', { name: /Bloquear Marina Duarte/ })
    await expect(botao).toBeDisabled()
    await expect(botao).toHaveAccessibleName(/não pode bloquear o seu próprio acesso/)
    await expect(page.getByText('Você não pode bloquear o seu próprio acesso.')).toBeVisible()
  })

  test('H12.2 sem violações de acessibilidade nas três abas', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(tabelaUsuarios(page)).toBeVisible()
    // Achado antigo do botão do avatar (label-content-name-mismatch), fora desta tela.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await page.getByRole('tab', { name: 'Perfis' }).click()
    await expect(
      page.getByRole('table', { name: /Permissões do perfil Administrador/ }),
    ).toBeVisible()
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await page.getByRole('tab', { name: 'Histórico' }).click()
    await expect(page.getByRole('table', { name: /Histórico de acessos/ })).toBeVisible()
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })
})
