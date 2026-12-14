import type { Page } from '@playwright/test'
import { entrarDireto, expect, test } from '../support/fixtures'

/**
 * P17 Varredura de demonstração: nenhum clique do menu ou dos atalhos pode levar a uma tela
 * quebrada. Em cada destino confere o título da página, a ausência de tela de erro e de erro no
 * console. Telas "Em breve" valem, mas entram como anotação `em-breve` do teste (para o relatório).
 */
const AREAS = [
  'Início',
  'Pix',
  'Transferências e pagamentos',
  'Cobrança',
  'Extrato',
  'Aprovações',
  'Cartões',
  'Limites',
  'Multicontas',
  'Tarifas',
  'Crédito',
  'Ajuda',
] as const

const TEXTOS_DE_ERRO =
  /Não foi possível carregar|Algo deu errado|Página não encontrada|Unexpected Application Error|Something went wrong/

/** Erros de página e de console desde a última conferência. */
function vigiar(page: Page) {
  const erros: string[] = []
  page.on('pageerror', (erro) => erros.push(`pageerror: ${erro.message}`))
  page.on('console', (mensagem) => {
    if (mensagem.type() === 'error') erros.push(`console: ${mensagem.text()}`)
  })
  return erros
}

async function itemDoMenu(page: Page, nome: string) {
  const menu = page.getByRole('navigation', { name: 'Menu principal' })
  if (!(await menu.isVisible())) await page.getByRole('button', { name: 'Abrir menu' }).click()
  await menu.getByRole('button', { name: nome, exact: true }).click()
}

/** Título visível, sem tela de erro e sem erro de console. Anota quando a tela é "Em breve". */
async function conferirTela(page: Page, erros: string[], destino: string) {
  await expect(page.getByRole('heading', { level: 1 }).first(), `${destino}: título`).toBeVisible()
  await expect(page.getByText(TEXTOS_DE_ERRO), `${destino}: tela de erro`).toHaveCount(0)
  const emBreve = page.getByText(
    /Esta área ainda não faz parte da demonstração|Em construção nesta rodada/,
  )
  if (await emBreve.first().isVisible()) {
    test.info().annotations.push({ type: 'em-breve', description: `${destino} (${page.url()})` })
  }
  expect(erros.splice(0), `${destino}: erros de console`).toEqual([])
}

test.describe('P17 Navegação: menu lateral e atalhos', () => {
  test('P17-a o menu lateral tem exatamente as áreas esperadas', async ({ page }) => {
    await entrarDireto(page, '/banco')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    const menu = page.getByRole('navigation', { name: 'Menu principal' })
    if (!(await menu.isVisible())) await page.getByRole('button', { name: 'Abrir menu' }).click()
    const nomes = await menu.getByRole('button').allTextContents()
    expect(
      nomes.map((nome) => nome.trim()).filter((nome) => AREAS.includes(nome as never)),
    ).toEqual([...AREAS])
  })

  for (const area of AREAS) {
    test(`P17-a ${area}: abre pelo menu e todos os atalhos da área abrem sem erro`, async ({
      page,
    }) => {
      const erros = vigiar(page)
      await entrarDireto(page, '/banco')
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      erros.splice(0)

      if (area !== 'Início') await itemDoMenu(page, area)
      await conferirTela(page, erros, `menu ${area}`)
      const endereco = page.url()

      // Atalhos da área (a faixa "Atalhos de ..."; o último bloco, "Organizar atalhos", não navega).
      const faixa = page.getByRole('list', { name: /^Atalhos/ }).first()
      if ((await faixa.count()) === 0) return
      const botoes = faixa.getByRole('button')
      const total = await botoes.count()
      let conferidos = 0
      for (let i = 0; i < total; i++) {
        const botao = page
          .getByRole('list', { name: /^Atalhos/ })
          .first()
          .getByRole('button')
          .nth(i)
        const nome = ((await botao.textContent()) ?? `atalho ${i + 1}`).trim()
        if (/Organizar atalhos/.test(nome)) continue
        await botao.click()
        await conferirTela(page, erros, `${area} > atalho "${nome}"`)
        if (page.url() !== endereco) await page.goBack()
        await expect(page.getByRole('list', { name: /^Atalhos/ }).first()).toBeVisible()
        erros.splice(0)
        conferidos++
      }
      test.info().annotations.push({ type: 'atalhos', description: `${area}: ${conferidos}` })
    })
  }
})
