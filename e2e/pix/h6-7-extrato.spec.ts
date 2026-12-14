import type { Page } from '@playwright/test'
import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

// H6.7 Extrato Pix (gestao-projeto/produto/epicos/E06-pix.md). Conta Atlas: Pix da carga
// inicial (src/demo/pix.ts) e agendamentos ativos, como "Clínica Vida Plena" (recorrente).
const EXTRATO = '/banco/pix/extrato'

const aba = (page: Page, nome: string) => page.getByRole('tab', { name: new RegExp(`^${nome}`) })

test.describe('H6.7 Extrato Pix', () => {
  test('H6.7-a pelo atalho, mostra a trilha e a lista agrupada por dia com o total do dia', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/pix')
    await page.getByRole('link', { name: 'Extrato Pix' }).first().click()
    await expect(page).toHaveURL(/\/banco\/pix\/extrato$/)
    const trilha = page.getByRole('navigation', { name: 'Você está em' })
    await expect(trilha).toContainText('Início')
    await expect(trilha).toContainText('Pix')
    await expect(trilha).toContainText('Extrato Pix')
    await expect(page.getByText(/Total do dia/).first()).toBeVisible()
    const dias = await page.getByRole('heading', { level: 2 }).allInnerTexts()
    expect(dias.length).toBeGreaterThan(1)
    // label-content-name-mismatch: botão do avatar ("MD" x "Menu de ..."), achado antigo da base.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H6.7-b as abas mostram só o tipo escolhido e Agendados traz os futuros', async ({
    page,
  }) => {
    await entrarDireto(page, EXTRATO)
    await aba(page, 'Recebidos').click()
    await expect(page.getByText('Pix recebido', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Pix enviado', { exact: true })).toHaveCount(0)
    await aba(page, 'Enviados').click()
    await expect(page.getByText('Pix enviado', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Pix recebido', { exact: true })).toHaveCount(0)
    await aba(page, 'Agendados').click()
    const painel = page.getByRole('tabpanel', { name: /Agendados/ })
    await expect(painel.getByText('Clínica Vida Plena').first()).toBeVisible()
    await expect(painel.getByText('Recorrente').first()).toBeVisible()
    await expect(painel.getByText('Pix recebido', { exact: true })).toHaveCount(0)
  })

  test('H6.7-c o período e a busca ajustam a lista e "Limpar filtros" desfaz', async ({ page }) => {
    await entrarDireto(page, EXTRATO)
    const todos = await page.getByText(/Total do dia/).count()

    await page.getByRole('button', { name: 'Filtrar' }).click()
    const filtros = page.getByRole('dialog', { name: 'Filtros' })
    await filtros.getByRole('radio', { name: 'Hoje' }).click()
    await filtros.getByRole('button', { name: 'Filtrar' }).click()
    await expect(page.getByText(/Total do dia/)).not.toHaveCount(todos)

    await page.getByRole('searchbox', { name: 'Buscar por nome ou chave' }).fill('zzzz-nada')
    await expect(page.getByText('Nenhum Pix encontrado')).toBeVisible()
    await page.getByRole('button', { name: 'Limpar filtros' }).click()
    await expect(page.getByText('Nenhum Pix encontrado')).toHaveCount(0)
    await expect(page.getByText(/Total do dia/)).toHaveCount(todos)
  })

  test('H6.7-d clicar numa linha realizada abre o comprovante; Pix recebido tem "Devolver"', async ({
    page,
  }) => {
    await entrarDireto(page, EXTRATO)
    await expect(page.getByRole('link', { name: /^Devolver Pix recebido/ }).first()).toBeVisible()
    await page
      .getByRole('link', { name: /^Ver comprovante: Pix recebido/ })
      .first()
      .click()
    await expect(page).toHaveURL(/\/banco\/comprovante\//)
  })

  test('P02c-a o ícone de comprovante de um Pix enviado abre o comprovante certo', async ({
    page,
  }) => {
    await entrarDireto(page, EXTRATO)
    const icone = page.getByRole('link', { name: /^Ver comprovante: Pix enviado/ }).first()
    await expect(icone).toBeVisible()
    const destino = await icone.getAttribute('href')
    expect(destino).toMatch(/^\/banco\/comprovante\//)
    await icone.click()
    await expect(page).toHaveURL(new RegExp(`${destino}$`))
  })

  test('P02c-b/c o recebido tem o ícone antes de "Devolver"; agendados não têm ícone; o teclado chega ao ícone', async ({
    page,
  }) => {
    await entrarDireto(page, EXTRATO)
    const linha = page.getByRole('listitem').filter({
      has: page.getByRole('link', { name: /^Devolver Pix recebido/ }),
    })
    const primeira = linha.first()
    const ordem = await primeira
      .getByRole('link')
      .evaluateAll((links) => links.map((l) => l.getAttribute('aria-label') ?? ''))
    expect(ordem[0]).toMatch(/^Ver comprovante: Pix recebido/)
    expect(ordem[1]).toMatch(/^Devolver Pix recebido/)

    // Pelo teclado: o ícone recebe o foco e o Enter abre o comprovante.
    const icone = primeira.getByRole('link', { name: /^Ver comprovante: Pix recebido/ })
    await icone.focus()
    await expect(icone).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/banco\/comprovante\//)

    await entrarDireto(page, EXTRATO)
    await aba(page, 'Agendados').click()
    await expect(page.getByText('Clínica Vida Plena').first()).toBeVisible()
    await expect(page.getByRole('link', { name: /^Ver comprovante: / })).toHaveCount(0)
  })

  test('H6.7-e com "Ocultar valores" nenhum valor aparece', async ({ page }) => {
    await entrarDireto(page, EXTRATO)
    await expect(page.getByText(/R\$\s?\d/).first()).toBeVisible()
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(page.getByText(/R\$\s?\d/)).toHaveCount(0)
  })

  test('H6.7-f um agendamento cancelado em Pix agendado some do Extrato Pix', async ({ page }) => {
    await entrarDireto(page, EXTRATO)
    await aba(page, 'Agendados').click()
    await expect(
      page
        .getByRole('tabpanel', { name: /Agendados/ })
        .getByText('Clínica Vida Plena')
        .first(),
    ).toBeVisible()

    await page.goto('/banco/pix/agendado')
    const linha = page.getByRole('row', { name: /Clínica Vida Plena/ })
    await linha.getByRole('button', { name: /Ver detalhes/ }).click()
    const painel = page.getByRole('dialog', { name: 'Detalhes do Pix agendado' })
    await painel.getByRole('button', { name: 'Cancelar recorrência' }).click()
    await page
      .getByRole('alertdialog', { name: 'Cancelar a recorrência inteira?' })
      .getByRole('button', { name: 'Sim, cancelar todos' })
      .click()
    await expect(painel).toBeHidden()

    await page.goto(EXTRATO)
    await aba(page, 'Agendados').click()
    await expect(page.getByText('Clínica Vida Plena')).toHaveCount(0)
  })

  test('H6.7-g com o recurso bloqueado, "Devolver" aparece com cadeado e aviso para o leitor de tela', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'ib:recursos-config',
        JSON.stringify({ versao: 1, bloqueados: ['pix.devolver'] }),
      )
    })
    await entrarDireto(page, EXTRATO)
    await expect(
      page
        .getByRole('link', { name: /^Devolver Pix recebido.*\(bloqueado na demonstração\)$/ })
        .first(),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: /^Devolver Pix recebido[^(]*$/ })).toHaveCount(0)
  })

  test('H6.7-h um Pix semanal aparece uma vez por envio futuro em Agendados', async ({ page }) => {
    await entrarDireto(page, EXTRATO)
    await aba(page, 'Agendados').click()
    const painel = page.getByRole('tabpanel', { name: /Agendados/ })
    await expect(painel.getByText('Larissa Almeida Oliveira')).toHaveCount(3)
  })
})
