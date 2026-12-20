import type { Page } from '@playwright/test'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const base = '/banco/extrato'

async function abrirFiltros(page: Page) {
  await page.getByRole('button', { name: /^Filtrar/ }).click()
  const painel = page.getByRole('dialog', { name: 'Filtros' })
  await expect(painel).toBeVisible()
  return painel
}

async function buscar(page: Page, texto: string) {
  await page.getByRole('textbox', { name: 'Buscar por nome ou descrição' }).fill(texto)
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-12T15:00:00Z'))
  await entrarDireto(page, base)
})

test.describe('H5.3 Tipos de movimentação', () => {
  test('H5.3-a exibe a contagem de cada aba e filtra os lançamentos', async ({ page }) => {
    const abas = page.getByRole('tablist', { name: 'Tipo de movimentação' })
    const tudo = abas.getByRole('tab', { name: /^Tudo [1-9]\d*$/ })
    const entradas = abas.getByRole('tab', { name: /^Entradas [1-9]\d*$/ })
    const saidas = abas.getByRole('tab', { name: /^Saídas [1-9]\d*$/ })
    const futuros = abas.getByRole('tab', { name: /^Futuros [1-9]\d*$/ })
    await expect(tudo).toHaveAttribute('aria-selected', 'true')
    await expect(entradas).toBeVisible()
    await expect(saidas).toBeVisible()
    await expect(futuros).toBeVisible()
    await futuros.click()
    await expect(page).toHaveURL(/\?tipo=futuros$/)
    await expect(futuros).toHaveAttribute('aria-selected', 'true')
    const painel = page.getByRole('tabpanel', { name: /^Futuros/ })
    await expect(painel.getByText('Agendado').first()).toBeVisible()
    await expect(painel.getByText('Saldo do dia')).toHaveCount(0)
    await entradas.click()
    await expect(page).toHaveURL(/\?tipo=entradas$/)
    await expect(entradas).toHaveAttribute('aria-selected', 'true')
    await expect(
      page.getByRole('tabpanel', { name: /^Entradas/ }).getByText('Agendado'),
    ).toHaveCount(0)
  })
})

test.describe('H5.4 Período, canais, valores e busca', () => {
  test('H5.4-a aplica os quatro períodos e valida as datas personalizadas', async ({ page }) => {
    for (const dias of [7, 15, 30, 90]) {
      const painel = await abrirFiltros(page)
      await painel.getByRole('radio', { name: `Últimos ${dias} dias` }).click()
      await painel.getByRole('button', { name: 'Filtrar' }).click()
      await expect(page.getByRole('button', { name: `Últimos ${dias} dias` })).toBeVisible()
    }
    await page.getByRole('button', { name: /^Últimos 90 dias/ }).click()
    const painel = page.getByRole('dialog', { name: 'Filtros' })
    await painel.getByRole('radio', { name: 'Personalizado' }).click()
    await painel.getByLabel('Início', { exact: true }).fill('01122026')
    await painel.getByLabel('Fim', { exact: true }).fill('30112026')
    await expect(painel.getByText('A data final vem antes da inicial.')).toBeVisible()
    await expect(painel.getByRole('button', { name: 'Filtrar' })).toBeDisabled()
    await painel.getByLabel('Fim', { exact: true }).fill('02122027')
    await expect(painel.getByText('Escolha um período de até 1 ano.')).toBeVisible()
    await expect(painel.getByRole('button', { name: 'Filtrar' })).toBeDisabled()
    await painel.getByLabel('Fim', { exact: true }).fill('12122026')
    await painel.getByRole('button', { name: 'Filtrar' }).click()
    await expect(page).toHaveURL(/de=2026-12-01&ate=2026-12-12/)
    await expect(page.getByText('01/12/2026 a 12/12/2026')).toBeVisible()
  })

  test('H5.4-b combina canais, faixa de valores e busca sem acento nem caixa', async ({ page }) => {
    const painel = await abrirFiltros(page)
    await painel.getByRole('button', { name: 'Boleto', exact: true }).click()
    await painel.getByRole('button', { name: 'Convênio', exact: true }).click()
    await painel.getByRole('textbox', { name: 'Valor mínimo' }).fill('300,00')
    await painel.getByRole('textbox', { name: 'Valor máximo' }).fill('400,00')
    await painel.getByRole('button', { name: 'Filtrar' }).click()
    await expect(page).toHaveURL(/canal=Boleto&canal=Conv%C3%AAnio&min=300%2C00&max=400%2C00/)
    await buscar(page, 'AGUAS de vila')
    await expect(page.getByText('Águas de Vila Aurora', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Papelaria Fio Dourado', { exact: true })).toHaveCount(0)
    const params = new URL(page.url()).searchParams
    expect(params.getAll('canal')).toEqual(['Boleto', 'Convênio'])
    expect(params.get('min')).toBe('300,00')
    expect(params.get('max')).toBe('400,00')
    expect(params.get('q')).toBe('AGUAS de vila')
  })

  test('H5.4-c mantém os filtros ao recarregar e voltar e permite limpar', async ({ page }) => {
    await buscar(page, 'Papelaria Fio Dourado')
    const urlAnterior = page.url()
    await expect(page.getByText('Papelaria Fio Dourado', { exact: true }).first()).toBeVisible()
    await page.reload()
    await expect(page.getByRole('textbox', { name: 'Buscar por nome ou descrição' })).toHaveValue(
      'Papelaria Fio Dourado',
    )
    await buscar(page, 'Águas de Vila Aurora')
    await expect(page.getByText('Águas de Vila Aurora', { exact: true }).first()).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(urlAnterior)
    await expect(page.getByText('Papelaria Fio Dourado', { exact: true }).first()).toBeVisible()
    const painel = await abrirFiltros(page)
    await painel.getByRole('button', { name: 'Limpar', exact: true }).click()
    await expect(page).toHaveURL(/\/banco\/extrato$/)
    await expect(page.getByRole('textbox', { name: 'Buscar por nome ou descrição' })).toBeEmpty()
  })

  test('H5.4-d mostra o estado vazio e restaura o padrão ao limpar', async ({ page }) => {
    await buscar(page, 'Sem movimentação para este exemplo')
    await expect(page.getByText('Nenhum resultado', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Limpar filtros' }).click()
    await expect(page).toHaveURL(/\/banco\/extrato$/)
    await expect(page.getByText('Nenhum resultado', { exact: true })).toHaveCount(0)
  })

  test('H5.4 acessibilidade e largura da página e do painel', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /^Tudo [1-9]\d*$/ })).toBeVisible()
    // O avatar da Topbar tem um achado conhecido no teste de regressão E03.
    const avatar = await page
      .getByRole('button', { name: 'Menu de Marina Duarte' })
      .getAttribute('id')
    const violacoes = await violacoesDeAcessibilidade(page)
    expect(
      violacoes.filter(
        (v) => !(v.startsWith('label-content-name-mismatch:') && v.endsWith(` -> #${avatar}`)),
      ),
    ).toEqual([])
    await semRolagemLateral(page)
    const painel = await abrirFiltros(page)
    expect(await violacoesDeAcessibilidade(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(painel).toBeHidden()
    await expect(page.getByRole('button', { name: 'Filtrar', exact: true })).toBeFocused()
  })
})

test('P01 bloqueia o comprovante separadamente e herda o bloqueio do Extrato', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem(
      'ib:recursos-config',
      JSON.stringify({ versao: 1, bloqueados: ['extrato.comprovante'] }),
    )
  })
  await page.reload()
  const link = page
    .getByRole('link', { name: /^Ver comprovante.*bloqueado na demonstração/ })
    .first()
  await expect(link).toBeVisible()
  await link.click()
  const bloqueio = page.getByRole('region', { name: 'Disponível na versão completa' })
  await expect(bloqueio).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Comprovante', level: 1 })).toBeVisible()

  await page.evaluate(() => {
    localStorage.setItem(
      'ib:recursos-config',
      JSON.stringify({ versao: 1, bloqueados: ['extrato'] }),
    )
  })
  await page.reload()
  await expect(bloqueio).toBeVisible()
  await page.goto(base)
  await expect(page.getByRole('heading', { name: 'Extrato', level: 1 })).toBeVisible()
  await expect(bloqueio).toBeVisible()
})
