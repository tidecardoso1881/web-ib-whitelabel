import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

// H6.1 Tela inicial do Pix: gestao-projeto/produto/epicos/E06-pix.md
// Ordem do protótipo (H6.1-a). Os com número têm o número no nome acessível.
const ATALHOS: (string | RegExp)[] = [
  'Receber Pix',
  'Enviar Pix',
  'Pix automático',
  'Enviar por planilha',
  'Minhas chaves',
  'Favorecidos cadastrados',
  'Limites da conta',
  'Extrato Pix',
  /^Aprovações, \d+ pendentes?$/,
  'Organizar atalhos',
]

test.describe('H6.1 Tela inicial do Pix', () => {
  test('H6.1-a Pix no menu abre a trilha "Início › Pix", o título e os 7 atalhos', async ({
    page,
  }) => {
    await entrarDireto(page)
    await page
      .getByRole('navigation', { name: 'Menu principal' })
      .getByRole('button', { name: 'Pix' })
      .click()
    await expect(page).toHaveURL(/\/banco\/pix$/)
    const trilha = page.getByRole('navigation', { name: 'Você está em' })
    await expect(trilha).toHaveText(/Início\s*Pix/)
    await expect(page.getByRole('heading', { level: 1, name: 'Pix' })).toBeVisible()
    const atalhos = page.getByRole('navigation', { name: 'Atalhos do Pix' })
    for (const nome of ATALHOS)
      await expect(atalhos.getByRole('button', { name: nome })).toBeVisible()
  })

  const destinosPix: [string, string, RegExp][] = [
    ['Receber Pix', 'Cobrar com QR Code', /\/banco\/pix\/cobrar$/],
    ['Enviar Pix', 'Pagar com Pix', /\/banco\/pix\/pagar$/],
    ['Pix automático', 'Pix automático', /\/banco\/pix\/automatico$/],
    ['Enviar por planilha', 'Enviar por planilha', /\/banco\/pix\/planilha$/],
    ['Minhas chaves', 'Minhas chaves', /\/banco\/pix\/chaves$/],
    ['Favorecidos cadastrados', 'Favorecidos cadastrados', /\/banco\/pix\/favorecidos$/],
    ['Extrato Pix', 'Extrato Pix', /\/banco\/pix\/extrato$/],
  ]
  for (const [atalho, titulo, url] of destinosPix) {
    test(`H6.1-b atalho "${atalho}" abre "${titulo}" com a trilha certa`, async ({ page }) => {
      await entrarDireto(page, '/banco/pix')
      await page
        .getByRole('navigation', { name: 'Atalhos do Pix' })
        .getByRole('button', { name: atalho })
        .click()
      await expect(page).toHaveURL(url)
      await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible()
      await expect(page.getByRole('navigation', { name: 'Você está em' })).toHaveText(
        new RegExp(`Início\\s*Pix\\s*${titulo}`),
      )
    })
  }

  const destinosBanco: [string | RegExp, string, RegExp][] = [
    ['Limites da conta', 'Limites', /\/banco\/limites$/],
    [/^Aprovações, \d+ pendentes?$/, 'Aprovações', /\/banco\/aprovacoes$/],
  ]
  for (const [atalho, titulo, url] of destinosBanco) {
    test(`H6.1-b atalho abre a área "${titulo}" com a trilha certa`, async ({ page }) => {
      await entrarDireto(page, '/banco/pix')
      await page
        .getByRole('navigation', { name: 'Atalhos do Pix' })
        .getByRole('button', { name: atalho })
        .click()
      await expect(page).toHaveURL(url)
      await expect(page.getByRole('heading', { level: 1, name: titulo, exact: true })).toBeVisible()
      const trilha = page.getByRole('navigation', { name: 'Você está em' })
      await expect(trilha).toHaveText(new RegExp(`^Início\\s*${titulo}$`))
    })
  }

  test('H6.1-b Pix automático, planilha e favorecidos abrem "Em breve"', async ({ page }) => {
    for (const atalho of ['Pix automático', 'Enviar por planilha', 'Favorecidos cadastrados']) {
      await entrarDireto(page, '/banco/pix')
      await page
        .getByRole('navigation', { name: 'Atalhos do Pix' })
        .getByRole('button', { name: atalho })
        .click()
      await expect(page.getByText(/Em breve nesta demonstração/)).toBeVisible()
    }
  })

  test('H6.1-b o link "N Pix agendados" do Resumo abre Pix agendado', async ({ page }) => {
    await entrarDireto(page, '/banco/pix')
    await page
      .getByRole('region', { name: 'Resumo das transações' })
      .getByRole('link', { name: /\d+ Pix agendados?/ })
      .click()
    await expect(page).toHaveURL(/\/banco\/pix\/agendado$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Pix agendado' })).toBeVisible()
  })

  const jeitos: [string, RegExp][] = [
    ['Pagar com copia e cola', /\/banco\/pix\/pagar\?modo=copia-e-cola$/],
    ['Pagar com QR Code', /\/banco\/pix\/ler-qr$/],
    ['Enviar com agência e conta', /\/banco\/pix\/pagar\?modo=agencia$/],
    ['Enviar com chave Pix', /\/banco\/pix\/pagar\?modo=chave$/],
  ]
  for (const [jeito, url] of jeitos) {
    test(`H6.1-b "${jeito}" abre a tela certa`, async ({ page }) => {
      await entrarDireto(page, '/banco/pix')
      await page
        .getByRole('list', { name: 'Como enviar' })
        .getByRole('button', { name: jeito })
        .click()
      await expect(page).toHaveURL(url)
      await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText('Pix')
    })
  }

  test('H6.1-c Contatos recorrentes: 10 contatos, cada um com "Enviar Pix para <nome>"', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/pix')
    const card = page.getByRole('region', { name: 'Contatos recorrentes' })
    const linhas = card.getByRole('row').filter({ has: page.getByRole('cell') })
    await expect(linhas).toHaveCount(10)
    const primeiro = (await linhas.first().getByRole('cell').first().innerText()).trim()
    await card.getByRole('link', { name: `Enviar Pix para ${primeiro}` }).click()
    await expect(page).toHaveURL(/\/banco\/pix\/pagar\?contato=/)
  })

  test('H6.1-d busca de favorecido: acha sem acento e avisa quando não acha', async ({ page }) => {
    await entrarDireto(page, '/banco/pix')
    const card = page.getByRole('region', { name: 'Enviar' })
    const busca = card.getByRole('searchbox', { name: 'Buscar favorecido por nome ou documento' })
    // Pega um nome real da lista de contatos para buscar sem acento.
    const nome = (
      await page
        .getByRole('region', { name: 'Contatos recorrentes' })
        .getByRole('row')
        .nth(1)
        .getByRole('cell')
        .first()
        .innerText()
    ).trim()
    const semAcento = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 5).toLowerCase()
    await busca.fill(semAcento)
    const achados = card.getByRole('list', { name: 'Favorecidos encontrados' })
    await achados
      .getByRole('link', { name: new RegExp(nome.split(' ')[0]) })
      .first()
      .click()
    await expect(page).toHaveURL(/\/banco\/pix\/pagar\?contato=/)

    await page.goBack()
    await busca.fill('zzqx')
    await expect(card.getByText(/Nenhum favorecido encontrado/)).toBeVisible()
    await busca.fill('z')
    await expect(card.getByText(/Nenhum favorecido encontrado/)).toHaveCount(0)
  })

  test('H6.1-e Minhas chaves: tipo, copiar e "Gerir chaves Pix"', async ({ page }) => {
    await entrarDireto(page, '/banco/pix')
    const card = page.getByRole('region', { name: 'Minhas chaves' })
    await expect(card.getByRole('listitem').first()).toBeVisible()
    await expect(card.getByRole('button', { name: /copiar/i }).first()).toBeVisible()
    await card.getByRole('link', { name: 'Gerir chaves Pix' }).click()
    await expect(page).toHaveURL(/\/banco\/pix\/chaves$/)
  })

  test(
    'H6.1-e sem chave ativa mostra "Você ainda não tem chave Pix"',
    {
      annotation: {
        type: 'pendente',
        description: 'Pendente: depende de Minhas chaves (H6.6) para excluir as chaves pela tela.',
      },
    },
    () => {
      test.fixme()
    },
  )

  test('H6.1-f trocar o período muda o gráfico e os totais; resumo, aprovações e limites aparecem', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/pix')
    const fluxo = page.getByRole('region', { name: 'Fluxo de caixa Pix' })
    const totais = fluxo.getByRole('definition')
    const grafico = fluxo.getByRole('img', { name: /Entradas e saídas por Pix/ })
    const periodos = fluxo.getByRole('radiogroup', { name: 'Período do fluxo de caixa' })
    const linhas = new Set<string>()
    const valores = new Set<string>()
    for (const p of ['1D', '1S', '1M', '3M', '6M', '1A']) {
      const opcao = periodos.getByRole('radio', { name: p })
      await opcao.click()
      await expect(opcao).toBeChecked()
      await expect(grafico).toHaveAccessibleName(/Entradas e saídas por Pix/)
      // Linhas e totais conferidos à parte, sem o nome do período, que sempre muda.
      await expect(grafico.locator('path')).toHaveCount(2)
      linhas.add(
        (await grafico.locator('path').evaluateAll((r) => r.map((e) => e.getAttribute('d')))).join(
          '|',
        ),
      )
      valores.add((await totais.allInnerTexts()).join('|'))
    }
    expect(linhas.size, 'cada período deve desenhar linhas diferentes').toBe(6)
    expect(valores.size, 'cada período deve ter totais diferentes').toBe(6)
    // Cada dia do gráfico é um botão que destaca o ponto e diz os valores.
    const dias = fluxo.getByRole('button', { name: /: entradas R\$ .*, saídas R\$ / })
    await dias.first().click()
    await expect(dias.first()).toHaveAttribute('aria-pressed', 'true')
    for (const bloco of ['Resumo das transações', 'Aprovações', 'Limites disponíveis'])
      await expect(page.getByRole('region', { name: bloco })).toBeVisible()
  })

  test('H6.1-g com "Ocultar valores" todo valor vira "R$ •••" e o gráfico esconde as linhas', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/pix')
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    const main = page.getByRole('main')
    await expect(main.getByText('R$ •••').first()).toBeVisible()
    await expect(main.getByText(/R\$\s?\d/)).toHaveCount(0)
    const fluxo = page.getByRole('region', { name: 'Fluxo de caixa Pix' })
    await expect(fluxo.getByRole('img', { name: /valores ocultos/ })).toBeVisible()
    await expect(fluxo.getByRole('img', { name: /valores ocultos/ }).locator('path')).toHaveCount(0)
    await expect(fluxo.getByRole('button', { name: /valores ocultos/ }).first()).toBeVisible()
  })

  test(
    'H6.1-h o que foi feito em outra tela do Pix aparece ao voltar',
    {
      annotation: {
        type: 'pendente',
        description:
          'Pendente: depende das telas de Minhas chaves, Pagar e Pix agendado; testado nos PRs delas.',
      },
    },
    () => {
      test.fixme()
    },
  )

  test('tela inicial do Pix sem violações de acessibilidade', async ({ page }) => {
    await entrarDireto(page, '/banco/pix')
    await expect(page.getByRole('heading', { level: 1, name: 'Pix' })).toBeVisible()
    // Ignorada só a do avatar, já reportada no PR 23.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('no tablet a tela inicial não rola para o lado', async ({ page, dispositivo }) => {
    test.skip(dispositivo !== 'tablet', 'critério de tablet')
    await entrarDireto(page, '/banco/pix')
    await expect(page.getByRole('heading', { level: 1, name: 'Pix' })).toBeVisible()
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(sobra).toBeLessThanOrEqual(0)
  })
})
