import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

// H6.5 Cobrar com QR Code: gestao-projeto/produto/epicos/E06-pix.md
const COBRAR = '/banco/pix/cobrar'

test.describe('H6.5 Cobrar com QR Code', () => {
  test('H6.5-a gerar QR Code estático sem valor mostra imagem, "Sem valor definido" e copia e cola', async ({
    page,
  }) => {
    await entrarDireto(page, COBRAR)
    await expect(page.getByRole('heading', { level: 1, name: 'Cobrar com QR Code' })).toBeVisible()
    await page.getByRole('textbox', { name: 'Descrição' }).fill('Pedido 77')
    await page.getByRole('button', { name: 'Gerar QR Code' }).click()
    const resultado = page.getByRole('region', { name: 'QR Code gerado' })
    await expect(resultado.getByRole('img', { name: 'QR Code da cobrança Pix' })).toBeVisible()
    await expect(resultado.getByText('Sem valor definido')).toBeVisible()
    await expect(resultado.getByRole('textbox', { name: 'Código copia e cola' })).toHaveValue(
      /^000201.*br\.gov\.bcb\.pix.*Pedido 77.*6304[0-9A-F]{4}$/,
    )
    await semRolagemLateral(page)
  })

  test('H6.5-a gerar QR Code dinâmico com valor mostra o valor e o identificador', async ({
    page,
  }) => {
    await entrarDireto(page, COBRAR)
    await page.getByRole('radio', { name: /Dinâmico/ }).click()
    await page.getByRole('textbox', { name: 'Valor' }).fill('125050')
    await expect(page.getByRole('textbox', { name: 'Valor' })).toHaveValue('1.250,50')
    await page.getByRole('button', { name: 'Gerar QR Code' }).click()
    const resultado = page.getByRole('region', { name: 'QR Code gerado' })
    await expect(resultado.getByText('R$ 1.250,50')).toBeVisible()
    await expect(resultado.getByText('Identificador')).toBeVisible()
    await expect(resultado.getByRole('textbox', { name: 'Código copia e cola' })).toHaveValue(
      /54071250\.50/,
    )
  })

  test('H6.5-b copiar mostra "Código copiado"; baixar salva a imagem do QR Code', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await entrarDireto(page, COBRAR)
    await page.getByRole('button', { name: 'Gerar QR Code' }).click()
    const resultado = page.getByRole('region', { name: 'QR Code gerado' })
    const codigo = await resultado
      .getByRole('textbox', { name: 'Código copia e cola' })
      .inputValue()
    await resultado.getByRole('button', { name: 'Copiar código' }).click()
    await expect(page.getByText('Código copiado').first()).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(codigo)
    const download = page.waitForEvent('download')
    await resultado.getByRole('button', { name: 'Baixar imagem' }).click()
    expect((await download).suggestedFilename()).toMatch(/^qr-code-pix-[\w-]+\.png$/)
  })

  test('H6.5-c sem chave ativa mostra o aviso e o caminho para Minhas chaves', async ({ page }) => {
    await entrarDireto(page, COBRAR)
    // Grava os dados do Pix (gerando um QR Code) e tira as chaves, como se não houvesse nenhuma.
    await page.getByRole('button', { name: 'Gerar QR Code' }).click()
    await expect(page.getByRole('region', { name: 'QR Code gerado' })).toBeVisible()
    await page.evaluate(() => {
      const k = 'ib:pix:atlas'
      const salvo = JSON.parse(localStorage.getItem(k) ?? '{}')
      salvo.data.chaves = []
      localStorage.setItem(k, JSON.stringify(salvo))
    })
    await page.reload()
    await expect(page.getByText('Você ainda não tem chave Pix ativa para cobrar')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Gerar QR Code' })).toHaveCount(0)
    await page.getByRole('link', { name: 'Cadastrar chave em Minhas chaves' }).click()
    await expect(page).toHaveURL(/\/banco\/pix\/chaves$/)
  })

  test('H6.5-d "Últimos QR Codes" mostra valor, descrição, data e situação, e reabre o QR Code', async ({
    page,
  }) => {
    await entrarDireto(page, COBRAR)
    const tabela = page.getByRole('table', { name: 'Últimos QR Codes' })
    for (const coluna of ['Valor', 'Descrição', 'Data', 'Situação'])
      await expect(tabela.getByRole('columnheader', { name: coluna })).toBeVisible()
    for (const situacao of ['Aberta', 'Paga', 'Expirada'])
      await expect(tabela.getByText(situacao).first()).toBeAttached()
    await tabela.getByRole('button', { name: /Abrir QR Code "Mensalidade"/ }).click()
    const janela = page.getByRole('dialog', { name: 'QR Code da cobrança' })
    await expect(janela.getByRole('img', { name: 'QR Code da cobrança Pix' })).toBeVisible()
    await expect(janela.getByText('Mensalidade', { exact: true })).toBeVisible()
  })

  test('H6.5 tela sem violações de acessibilidade, antes e depois de gerar', async ({ page }) => {
    // Sem animação: o axe mede o contraste do aviso já parado, não no meio do surgimento.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await entrarDireto(page, COBRAR)
    await expect(page.getByRole('heading', { level: 1, name: 'Cobrar com QR Code' })).toBeVisible()
    // Avatar "MD" com nome "Menu de Marina Duarte": achado já reportado no PR 23 (qa-e2e.md).
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await page.getByRole('button', { name: 'Gerar QR Code' }).click()
    await expect(page.getByRole('region', { name: 'QR Code gerado' })).toBeVisible()
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })
})
