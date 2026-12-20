import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

// Regressão do E3 Estrutura do portal: gestao-projeto/produto/epicos/E03-estrutura-do-portal.md
test.describe('E3 Estrutura do portal', () => {
  test('H3.1-b o olho esconde o saldo e muda de ícone; H3.3-b continua oculto ao voltar', async ({
    page,
  }) => {
    await entrarDireto(page)
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(page.getByRole('button', { name: 'Mostrar valores' })).toBeVisible()
    await expect(page.getByRole('banner').getByText('R$ •••')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('banner').getByText('R$ •••')).toBeVisible()
  })

  test('H3.2-b/c Início destacado e Extrato abre na sua rota', async ({ page }) => {
    await entrarDireto(page)
    const menu = page.getByRole('navigation', { name: 'Menu principal' })
    await expect(menu.getByRole('button', { name: 'Início' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await menu.getByRole('button', { name: 'Extrato' }).click()
    await expect(page).toHaveURL(/\/banco\/extrato$/)
    await expect(page.getByRole('heading', { name: 'Extrato', level: 1 })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Últimos 30 dias/ })).toBeVisible()
    await expect(page.getByRole('banner').getByText('R$ 248.930,15')).toBeVisible()
    await expect(menu.getByRole('button', { name: 'Extrato' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('H3.2-d menu: aberto no computador, só ícones no tablet', async ({ page, dispositivo }) => {
    await entrarDireto(page)
    const alternar = page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', {
      name: /(Abrir|Fechar) menu/,
    })
    await expect(alternar).toHaveAttribute(
      'aria-expanded',
      dispositivo === 'tablet' ? 'false' : 'true',
    )
    if (dispositivo === 'tablet') {
      await alternar.click()
      await expect(alternar).toHaveAttribute('aria-expanded', 'true')
    }
  })

  test('H3.4-a/b trocar o tema muda o portal sem recarregar e fica guardado', async ({
    page,
    tema,
  }) => {
    await entrarDireto(page)
    const html = page.locator('html')
    await expect(html).toHaveAttribute('data-theme', tema)
    const outro = tema === 'dark' ? 'light' : 'dark'
    await page
      .getByRole('button', { name: outro === 'light' ? 'Usar tema claro' : 'Usar tema escuro' })
      .click()
    await expect(html).toHaveAttribute('data-theme', outro)
    await page.reload()
    await expect(html).toHaveAttribute('data-theme', outro)
  })

  test('H3.5-a/b rodapé com pesquisa, Fale conosco e dúvidas', async ({ page }) => {
    await entrarDireto(page)
    const rodape = page.getByRole('contentinfo')
    await expect(rodape.getByText('Fale conosco')).toBeVisible()
    await expect(rodape.getByText('Ficou com alguma dúvida?')).toBeVisible()
    await rodape.getByRole('button', { name: 'Nota 5' }).click()
    await page
      .getByRole('dialog', { name: 'Enviar avaliação' })
      .getByRole('button', { name: 'Enviar' })
      .click()
    await expect(rodape.getByText('Obrigado pela sua opinião')).toBeVisible()
  })

  test('H3.6-a/b tela estreita mostra o aviso, e ao alargar a página volta', async ({ page }) => {
    await page.goto('/entrar')
    const tamanho = page.viewportSize()!
    await page.setViewportSize({ width: 600, height: tamanho.height })
    await expect(
      page.getByRole('heading', { name: 'Esta demonstração foi feita para computador e tablet' }),
    ).toBeVisible()
    await page.setViewportSize(tamanho)
    await expect(page.getByRole('heading', { name: 'Acesse sua conta' })).toBeVisible()
  })

  test('portal sem violações de acessibilidade no tema do projeto', async ({ page }) => {
    await entrarDireto(page)
    await expect(page.getByRole('navigation', { name: 'Menu principal' })).toBeVisible()
    // Problema conhecido, reportado ao time (QA, 12/12): o botão do avatar mostra "MD" mas se
    // chama "Menu de Marina Duarte" (WCAG 2.5.3). Tirar daqui quando for corrigido.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })
})
