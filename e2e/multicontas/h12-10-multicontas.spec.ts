import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

// H12.10 Multicontas (gestao-projeto/produto/epicos/E12-conta-e-configuracoes.md). Usuário demo
// com 3 contas (Atlas, Nova Rota e Ateliê Verde); a conta atual do teste é a Atlas.
const MULTICONTAS = '/banco/multicontas'

test.describe('H12.10 Multicontas', () => {
  test('H12.10-a mostra o saldo total, a quantidade de contas, o agendado e uma linha por conta', async ({
    page,
  }) => {
    await entrarDireto(page, MULTICONTAS)
    await expect(page.getByRole('heading', { level: 1, name: 'Multicontas' })).toBeVisible()
    const trilha = page.getByRole('navigation', { name: 'Você está em' })
    await expect(trilha.getByRole('link', { name: 'Início' })).toHaveAttribute('href', '/banco')
    const resumo = page.getByRole('region', { name: 'Resumo das contas' })
    for (const nome of ['Saldo total', 'Contas', 'Total agendado'])
      await expect(resumo.getByText(nome, { exact: true })).toBeVisible()
    await expect(resumo.getByText('3', { exact: true })).toBeVisible()
    const tabela = page.getByRole('table', { name: 'Contas do usuário' })
    await expect(tabela.getByRole('row')).toHaveCount(4)
    for (const empresa of [/Atlas Comércio/, /Nova Rota/, /Ateliê Verde/])
      await expect(tabela.getByText(empresa)).toBeVisible()
    await expect(tabela.getByText(/^CNPJ \d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$/)).toHaveCount(3)
    for (const cabecalho of ['Saldo', 'Entradas do dia', 'Saídas do dia', 'Agendado'])
      await expect(tabela.getByRole('columnheader', { name: new RegExp(cabecalho) })).toBeVisible()
  })

  test('H12.10-b a seção "Próximos 7 dias" mostra entradas e saídas previstas por dia', async ({
    page,
  }) => {
    await entrarDireto(page, MULTICONTAS)
    const secao = page.getByRole('region', { name: 'Próximos 7 dias' })
    await expect(secao.getByRole('listitem')).toHaveCount(7)
    await expect(secao.getByText('Entradas', { exact: true })).toHaveCount(7)
    await expect(secao.getByText('Saídas', { exact: true })).toHaveCount(7)
    await expect(secao.getByText(/R\$\s?\d/).first()).toBeVisible()
  })

  test('H12.10-c "Acessar esta conta" troca a conta e leva à Home dela', async ({
    page,
    dispositivo,
  }) => {
    await entrarDireto(page, MULTICONTAS)
    const tabela = page.getByRole('table', { name: 'Contas do usuário' })
    await tabela.getByRole('button', { name: /^Acessar esta conta: Nova Rota/ }).click()
    await expect(page).toHaveURL(/\/banco$/)
    // No tablet os dados da empresa ficam dentro de um menu do topo; no computador, à vista.
    if (dispositivo === 'computador') {
      await expect(
        page
          .getByRole('banner')
          .getByText(/Nova Rota/)
          .first(),
      ).toBeVisible()
    }
    // Voltando, a conta atual agora é a Nova Rota.
    await page.goto(MULTICONTAS)
    const linha = page.getByRole('row', { name: /Nova Rota/ })
    await expect(linha.getByText('Conta atual')).toBeVisible()
  })

  test('H12.10-d a conta atual vem marcada e sem o botão de acessar', async ({ page }) => {
    await entrarDireto(page, MULTICONTAS)
    const atlas = page.getByRole('row', { name: /Atlas Comércio/ })
    await expect(atlas.getByText('Conta atual')).toBeVisible()
    await expect(atlas.getByRole('button', { name: /Acessar esta conta/ })).toHaveCount(0)
    const outra = page.getByRole('row', { name: /Ateliê Verde/ })
    await expect(outra.getByRole('button', { name: /Acessar esta conta/ })).toBeVisible()
  })

  test('H12.10-e com "Ocultar valores" nenhum valor aparece', async ({ page }) => {
    await entrarDireto(page, MULTICONTAS)
    await expect(page.getByText(/R\$\s?\d/).first()).toBeVisible()
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(page.getByText(/R\$\s?\d/)).toHaveCount(0)
  })

  test('H12.10 a tela não rola para o lado e não tem falha de acessibilidade', async ({ page }) => {
    await entrarDireto(page, MULTICONTAS)
    await expect(page.getByRole('table', { name: 'Contas do usuário' })).toBeVisible()
    await semRolagemLateral(page)
    // label-content-name-mismatch: botão do avatar ("MD" x "Menu de ..."), achado antigo da base.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H12.10 se o serviço falha, mostra o aviso padrão e "Tentar de novo" recarrega', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('ib:servicos-falha', 'multicontas'))
    await entrarDireto(page, MULTICONTAS)
    await expect(page.getByText('Não foi possível carregar os dados')).toBeVisible()
    await page.evaluate(() => localStorage.removeItem('ib:servicos-falha'))
    await page.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(page.getByRole('table', { name: 'Contas do usuário' })).toBeVisible()
  })

  test('H12.10 com o recurso bloqueado, a rota mostra "Disponível na versão completa"', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('ib:recursos-config', '{"versao":1,"bloqueados":["multicontas"]}'),
    )
    await entrarDireto(page, MULTICONTAS)
    await expect(page.getByRole('heading', { name: 'Disponível na versão completa' })).toBeVisible()
    await expect(page.getByRole('table', { name: 'Contas do usuário' })).toHaveCount(0)
  })

  test('H12.10-f o card Multicontas da Home mostra o mesmo saldo e a mesma quantidade de contas da tela', async ({
    page,
  }) => {
    await entrarDireto(page, MULTICONTAS)
    const resumo = page.getByRole('region', { name: 'Resumo das contas' })
    await expect(resumo.getByText('3', { exact: true })).toBeVisible()
    const saldoTela = (await resumo.getByText(/^R\$/).first().textContent())?.trim()

    await page.goto('/banco')
    const cartao = page.getByRole('region', { name: /^Multicontas/ })
    await expect(cartao.getByText('Total de contas')).toBeVisible()
    await expect(cartao.getByText('3', { exact: true })).toBeVisible()
    await expect(cartao.getByText(saldoTela ?? '')).toBeVisible()
  })
})
