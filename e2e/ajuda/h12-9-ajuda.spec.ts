import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

/**
 * H12.9 Ajuda. 6 categorias com 4 perguntas cada (24 no total). A pergunta sobre o token é a
 * única que tem "token" no texto; o telefone e o horário vêm do serviço simulado.
 */

const URL = '/banco/ajuda'
const busca = (page: import('@playwright/test').Page) =>
  page.getByRole('searchbox', { name: 'Buscar na Ajuda' })

test.describe('H12.9 Ajuda', () => {
  test('H12.9-a a busca aparece em destaque e as 6 categorias trazem 4 perguntas em sanfona', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('heading', { level: 1, name: 'Ajuda' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText('Início')
    await expect(busca(page)).toBeVisible()
    const nomes = ['Pix', 'Transferências', 'Cobrança', 'Cartões', 'Crédito', 'Acesso e segurança']
    for (const nome of nomes) {
      const secao = page.getByRole('region', { name: nome, exact: true })
      await expect(secao.getByRole('heading', { level: 2, name: nome })).toBeVisible()
      await expect(secao.getByRole('button', { expanded: false })).toHaveCount(4)
    }
    await expect(page.getByRole('main').getByRole('link', { name: 'Ajuda' })).toHaveCount(0)
    await semRolagemLateral(page)
  })

  test('H12.9-b a busca filtra sem acento nem maiúsculas, destaca o termo e mostra o vazio com a saída para o atendimento', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await busca(page).fill('TOKEN')
    await expect(page.getByText('1 pergunta encontrada')).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Acesso e segurança' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Pix' })).toHaveCount(0)
    // A marca só aparece depois que a sanfona abre: espera a que tem o termo.
    await expect(page.locator('mark').filter({ hasText: /token/i }).first()).toBeVisible()

    await busca(page).fill('ate que horas')
    await expect(page.getByRole('heading', { level: 2, name: 'Transferências' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Pix' })).toHaveCount(0)

    await busca(page).fill('xyzabc')
    await expect(page.getByText('Nenhuma pergunta encontrada', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Pix' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Falar com o atendimento' }).click()
    await expect(page.getByRole('region', { name: 'Atendimento' })).toBeFocused()
  })

  test('H12.9-c avaliar uma resposta mostra o agradecimento, marca a escolha e continua depois de recarregar', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    const pix = page.getByRole('region', { name: 'Pix', exact: true })
    await pix.getByRole('button', { name: 'Qual é o limite do Pix à noite?' }).click()
    await pix.getByRole('button', { name: 'Ajudou', exact: true }).click()
    await expect(pix.getByText('Obrigado pela avaliação')).toBeVisible()
    await expect(pix.getByText('Você marcou: Ajudou')).toBeVisible()
    await expect(pix.getByRole('button', { name: 'Ajudou', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await pix.getByRole('button', { name: 'Não ajudou' }).click()
    await expect(pix.getByText('Você marcou: Não ajudou')).toBeVisible()

    await page.reload()
    const depois = page.getByRole('region', { name: 'Pix', exact: true })
    await depois.getByRole('button', { name: 'Qual é o limite do Pix à noite?' }).click()
    await expect(depois.getByText('Você marcou: Não ajudou')).toBeVisible()
    await expect(depois.getByRole('button', { name: 'Não ajudou' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('H12.9-d o atendimento mostra telefones, horário e o chat em breve', async ({ page }) => {
    await entrarDireto(page, URL)
    const bloco = page.getByRole('region', { name: 'Atendimento' })
    await expect(bloco.getByText('(11) 4000-1234')).toBeVisible()
    await expect(bloco.getByText('0800 000 1234')).toBeVisible()
    await expect(bloco.getByText(/Segunda a sexta/)).toBeVisible()
    await expect(bloco.getByText('Em breve nesta demonstração')).toBeVisible()
    await expect(bloco.getByText('Chat com o atendimento')).toBeVisible()
  })

  test('H12.9-e a tela não tem violações de acessibilidade, com a busca e uma resposta aberta', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await page
      .getByRole('region', { name: 'Pix', exact: true })
      .getByRole('button', { name: 'Qual é o limite do Pix à noite?' })
      .click()
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await busca(page).fill('token')
    await expect(page.locator('mark').first()).toBeVisible()
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H12.9-f se o serviço falha, a tela avisa e permite tentar de novo', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ib:servicos-falha', 'ajuda'))
    await entrarDireto(page, URL)
    const alerta = page.getByRole('alert').filter({ hasText: 'Não foi possível carregar os dados' })
    await expect(alerta).toBeVisible()
    await page.evaluate(() => localStorage.removeItem('ib:servicos-falha'))
    await alerta.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(alerta).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 2, name: 'Pix' })).toBeVisible()
  })

  test('H12.9-g com o recurso Ajuda bloqueado, a rota mostra "Disponível na versão completa"', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('ib:recursos-config', '{"versao":1,"bloqueados":["ajuda"]}'),
    )
    await entrarDireto(page, URL)
    await expect(page.getByRole('heading', { name: 'Disponível na versão completa' })).toBeVisible()
  })
})
