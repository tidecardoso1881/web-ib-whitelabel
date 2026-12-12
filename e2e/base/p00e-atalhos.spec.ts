import type { Locator, Page } from '@playwright/test'
import { entrarDireto, expect, test } from '../support/fixtures'

// P00e Organizar atalhos: reordenar e padrão (critérios P00b-k a o). Faixa do Pix e de uma área
// "em breve" (Cobrança), porque a Home não tem faixa de atalhos.
const PIX = '/banco/pix'
const COBRANCA = '/banco/em-breve/cobranca'
const CHAVE_COBRANCA = 'ib:atalhos:cobranca'

const faixa = (page: Page) => page.getByRole('list', { name: /^Atalhos/ })

/** Nomes dos atalhos na faixa, na ordem (sem o bloco "Organizar atalhos"). */
async function ordemNaFaixa(page: Page) {
  const botoes = faixa(page).getByRole('button')
  const nomes = await botoes.allInnerTexts()
  return nomes
    .map((n) => n.replace(/\s+/g, ' ').trim())
    .filter((n) => n !== 'Organizar atalhos')
    .map((n) => n.replace(/ \(novidade\)$/, ''))
}

async function abrirOrganizar(page: Page) {
  await faixa(page).getByRole('button', { name: 'Organizar atalhos' }).click()
  const painel = page.getByRole('dialog', { name: 'Organizar atalhos' })
  await expect(painel).toBeVisible()
  return painel
}

async function arrastar(page: Page, de: Locator, para: Locator) {
  const a = (await de.boundingBox())!
  const b = (await para.boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + 12, { steps: 4 })
  // Devagar e com uma pausa no fim: o dnd-kit anima as linhas e mede o alvo a cada passo.
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 4, { steps: 25 })
  await page.waitForTimeout(250)
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 6)
  await page.waitForTimeout(150)
  await page.mouse.up()
  // Espera a animação de soltar terminar antes do próximo clique, como uma pessoa faria.
  await page.waitForTimeout(400)
}

test.describe('P00e Organizar atalhos', () => {
  test('P00b-n sem nada salvo, todos aparecem na ordem predefinida', async ({ page }) => {
    await entrarDireto(page, COBRANCA)
    expect(await ordemNaFaixa(page)).toEqual([
      'Emitir boleto',
      'Carteira',
      'Arquivo de remessa',
      'Relatórios',
    ])
    const painel = await abrirOrganizar(page)
    await expect(painel.getByRole('checkbox')).toHaveCount(4)
    for (const caixa of await painel.getByRole('checkbox').all()) await expect(caixa).toBeChecked()
  })

  test('P00b-k arrastar muda a ordem na faixa e ela continua depois de recarregar', async ({
    page,
  }) => {
    await entrarDireto(page, PIX)
    const antes = await ordemNaFaixa(page)
    const painel = await abrirOrganizar(page)
    await arrastar(
      page,
      painel.getByRole('button', { name: `Arrastar ${antes[0]}` }),
      painel.getByRole('button', { name: `Arrastar ${antes[2]}` }),
    )
    await painel.getByRole('button', { name: 'Salvar' }).click()
    await expect(painel).toBeHidden()
    const depois = await ordemNaFaixa(page)
    expect(depois).toEqual([antes[1], antes[2], antes[0], ...antes.slice(3)])
    await page.reload()
    expect(await ordemNaFaixa(page)).toEqual(depois)
  })

  test('P00b-l mover pelos botões muda a ordem e o anúncio aparece', async ({ page }) => {
    await entrarDireto(page, COBRANCA)
    const painel = await abrirOrganizar(page)
    await painel.getByRole('button', { name: 'Mover Emitir boleto para baixo' }).click()
    await expect(painel.getByRole('status', { name: 'Posição dos atalhos' })).toHaveText(
      'Emitir boleto movido para a posição 2 de 4',
    )
    await painel.getByRole('button', { name: 'Mover Relatórios para cima' }).click()
    await expect(painel.getByRole('status', { name: 'Posição dos atalhos' })).toHaveText(
      'Relatórios movido para a posição 3 de 4',
    )
    await expect(painel.getByRole('button', { name: 'Mover Carteira para cima' })).toBeDisabled()
    await painel.getByRole('button', { name: 'Salvar' }).click()
    await expect(painel).toBeHidden()
    expect(await ordemNaFaixa(page)).toEqual([
      'Carteira',
      'Emitir boleto',
      'Relatórios',
      'Arquivo de remessa',
    ])
  })

  test('P00b-m "Restaurar padrão" volta à ordem e à visibilidade predefinidas', async ({
    page,
  }) => {
    await entrarDireto(page, COBRANCA)
    let painel = await abrirOrganizar(page)
    await painel.getByRole('button', { name: 'Mover Relatórios para cima' }).click()
    await painel.getByRole('checkbox', { name: 'Carteira' }).click()
    await painel.getByRole('button', { name: 'Salvar' }).click()
    await expect(painel).toBeHidden()
    expect(await ordemNaFaixa(page)).toEqual(['Emitir boleto', 'Relatórios', 'Arquivo de remessa'])

    painel = await abrirOrganizar(page)
    await painel.getByRole('button', { name: 'Restaurar padrão' }).click()
    await painel.getByRole('button', { name: 'Salvar' }).click()
    await expect(painel).toBeHidden()
    expect(await ordemNaFaixa(page)).toEqual([
      'Emitir boleto',
      'Carteira',
      'Arquivo de remessa',
      'Relatórios',
    ])
  })

  test('P00b-o escolha salva no formato novo: atalho que não estava salvo entra visível no fim', async ({
    page,
  }) => {
    await page.addInitScript((chave) => {
      localStorage.setItem(
        chave,
        JSON.stringify({ versao: 2, ordem: ['relatorios', 'emitir'], ocultos: ['emitir'] }),
      )
    }, CHAVE_COBRANCA)
    await entrarDireto(page, COBRANCA)
    expect(await ordemNaFaixa(page)).toEqual(['Relatórios', 'Carteira', 'Arquivo de remessa'])
  })

  test('P00b-o escolha salva no formato antigo (lista de visíveis) continua valendo', async ({
    page,
  }) => {
    await page.addInitScript((chave) => {
      localStorage.setItem(chave, JSON.stringify(['relatorios', 'emitir']))
    }, CHAVE_COBRANCA)
    await entrarDireto(page, COBRANCA)
    expect(await ordemNaFaixa(page)).toEqual(['Emitir boleto', 'Relatórios'])
  })
})
