import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

/**
 * H12.4 Dados cadastrais. Conta Atlas: um representante (Marina Duarte), sem solicitações
 * no começo.
 */

const URL = '/banco/conta/dados'

test.describe('H12.4 Dados cadastrais', () => {
  test('H12.4-a mostra empresa, endereço, contato, representantes e conta', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('heading', { level: 1, name: 'Dados cadastrais' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText(
      'Minha conta',
    )
    for (const nome of ['Empresa', 'Endereço', 'Contato', 'Representantes', 'Conta']) {
      await expect(page.getByRole('heading', { level: 2, name: nome, exact: true })).toBeVisible()
    }
    const empresa = page.locator('section', {
      has: page.getByRole('heading', { name: 'Empresa', exact: true }),
    })
    for (const rotulo of ['Razão social', 'Nome fantasia', 'CNPJ', 'Abertura', 'Natureza']) {
      await expect(empresa.getByText(rotulo, { exact: true })).toBeVisible()
    }
    await expect(empresa.getByText('21/05/2018')).toBeVisible()
    const tabela = page.getByRole('table', { name: 'Representantes da empresa' })
    for (const coluna of ['Nome', 'CPF', 'Cargo', 'Poderes']) {
      await expect(tabela.getByRole('columnheader', { name: coluna })).toBeVisible()
    }
    await expect(tabela.getByText('Marina Duarte')).toBeVisible()
    await expect(tabela.getByText('***.456.789-**')).toBeVisible()
    const conta = page.locator('section', {
      has: page.getByRole('heading', { name: 'Conta', exact: true }),
    })
    await expect(conta.getByText('Agência', { exact: true })).toBeVisible()
    await expect(conta.getByText('12345-6')).toBeVisible()
    await semRolagemLateral(page)
  })

  test('H12.4-b motivo curto mostra o erro no campo', async ({ page }) => {
    await entrarDireto(page, URL)
    await page.getByRole('button', { name: 'Solicitar alteração' }).click()
    const janela = page.getByRole('dialog', { name: 'Solicitar alteração' })
    const motivo = janela.getByLabel('Motivo da alteração')
    await motivo.fill('curto')
    await janela.getByRole('button', { name: 'Enviar solicitação' }).click()
    await expect(janela.getByText(/Conte o motivo em 10 a 500/)).toBeVisible()
    await expect(motivo).toBeFocused()
    await expect(motivo).toHaveAttribute('aria-invalid', 'true')
  })

  test('H12.4-b enviar o motivo mostra o protocolo e a solicitação "Em análise" na tela', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await expect(page.getByText('Nenhuma solicitação')).toBeVisible()
    await page.getByRole('button', { name: 'Solicitar alteração' }).click()
    const janela = page.getByRole('dialog', { name: 'Solicitar alteração' })
    await janela.getByLabel('Motivo da alteração').fill('Mudamos o endereço da sede.')
    await janela.getByRole('button', { name: 'Enviar solicitação' }).click()
    const enviada = page.getByRole('dialog', { name: 'Solicitação enviada' })
    await expect(enviada.getByText(/ALT-\d{8}-\d{3}/)).toBeVisible()
    await enviada.getByRole('button', { name: 'Concluir' }).click()
    await expect(enviada).toBeHidden()
    const lista = page.getByRole('table', { name: /Solicitações de alteração/ })
    await expect(lista.getByText(/ALT-\d{8}-\d{3}/)).toBeVisible()
    await expect(lista.getByText('Em análise')).toBeVisible()
    await expect(lista.getByText('Mudamos o endereço da sede.')).toBeVisible()
  })

  test('acessibilidade: a tela não tem violações (WCAG AA)', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('table', { name: 'Representantes da empresa' })).toBeVisible()
    // label-content-name-mismatch: achado antigo do botão do avatar, fora desta tela.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await page.getByRole('button', { name: 'Solicitar alteração' }).click()
    await expect(page.getByRole('dialog', { name: 'Solicitar alteração' })).toBeVisible()
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })
})
