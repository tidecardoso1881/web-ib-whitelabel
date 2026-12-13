import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const rota = '/banco/tarifas'

test.describe('H12.8 Tarifas', () => {
  test('H12.8-a mostra o pacote atual e as tarifas avulsas', async ({ page }) => {
    await entrarDireto(page, rota)
    await expect(page.getByRole('heading', { level: 1, name: 'Tarifas' })).toBeVisible()
    const trilha = page.getByRole('navigation', { name: 'Você está em' })
    await expect(trilha).toContainText('Início')
    await expect(trilha).toContainText('Tarifas')

    const pacote = page.getByRole('region', { name: 'Pacote atual' })
    await expect(pacote.getByText('Pacote Empresa Essencial')).toBeVisible()
    await expect(pacote.getByText(/Mensalidade/)).toBeVisible()
    await expect(pacote.getByRole('heading', { name: 'O que inclui' })).toBeVisible()
    await expect(pacote.getByRole('listitem').first()).toBeVisible()

    const tabela = page.getByRole('table', { name: 'Tarifas avulsas' })
    await expect(tabela).toBeVisible()
    for (const nome of ['Serviço', 'Valor por uso', 'Gratuitas por mês']) {
      await expect(tabela.getByRole('columnheader', { name: nome })).toBeVisible()
    }
    for (const servico of [
      'TED',
      'Boleto emitido',
      'Boleto pago (recebido)',
      'Pix pessoa jurídica',
      'Saque',
      'Segunda via de cartão',
    ]) {
      await expect(tabela.getByRole('cell', { name: servico, exact: true })).toBeVisible()
    }
    await expect(tabela.getByRole('cell', { name: 'Não tem' })).toBeVisible()
    await expect(tabela.getByRole('cell', { name: '5 por mês' })).toBeVisible()
    await semRolagemLateral(page)
  })

  test('H12.8-b a busca filtra pelo serviço e o vazio tem "Limpar busca"', async ({ page }) => {
    await entrarDireto(page, rota)
    const tabela = page.getByRole('table', { name: 'Tarifas avulsas' })
    await expect(tabela).toBeVisible()
    const busca = page.getByRole('searchbox', { name: 'Buscar serviço' })

    await busca.fill('PIX PESSOA JURIDICA')
    await expect(tabela.getByRole('row')).toHaveCount(2)
    await expect(tabela.getByRole('cell', { name: 'Pix pessoa jurídica' })).toBeVisible()

    await busca.fill('xyz')
    const vazio = page.getByRole('status').filter({ hasText: 'Nenhum serviço encontrado' })
    await expect(vazio).toBeVisible()
    await vazio.getByRole('button', { name: 'Limpar busca' }).click()
    await expect(busca).toHaveValue('')
    await expect(tabela.getByRole('row')).toHaveCount(7)
  })

  test('H12.8-c "Cobradas neste mês" mostra a lista com total ou o estado vazio', async ({
    page,
  }) => {
    await entrarDireto(page, rota)
    const bloco = page.getByRole('region', { name: 'Cobradas neste mês' })
    await expect(bloco).toBeVisible()
    await expect(
      bloco.getByText(/Total cobrado no mês|Nenhuma tarifa cobrada neste mês/),
    ).toBeVisible()
  })

  test('H12.8 a tela não tem violações de acessibilidade', async ({ page }) => {
    await entrarDireto(page, rota)
    await expect(page.getByRole('table', { name: 'Tarifas avulsas' })).toBeVisible()
    await expect(
      page
        .getByRole('region', { name: 'Cobradas neste mês' })
        .getByText(/Total cobrado no mês|Nenhuma tarifa cobrada neste mês/),
    ).toBeVisible()
    // label-content-name-mismatch: botão do avatar ("MD" x "Menu de ..."), achado antigo da base.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H12.8 falha do serviço mostra o aviso com "Tentar de novo"', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ib:servicos-falha', 'tarifas'))
    await entrarDireto(page, rota)
    await expect(page.getByText('Não foi possível carregar os dados').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Tentar de novo' }).first()).toBeVisible()
  })

  test('H12.8 recurso bloqueado mostra "Disponível na versão completa"', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('ib:recursos-config', '{"versao":1,"bloqueados":["tarifas"]}'),
    )
    await entrarDireto(page, rota)
    await expect(page.getByRole('heading', { name: 'Disponível na versão completa' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: 'Tarifas' })).toBeVisible()
  })
})
