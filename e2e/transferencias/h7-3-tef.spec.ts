import { createRequire } from 'node:module'
import type { Page } from '@playwright/test'
import type axeCore from 'axe-core'
import { entrarDireto, expect, semRolagemLateral, test } from '../support/fixtures'

const painel = '/banco/transferencias'
const tef = `${painel}/tef`
const novaRota = 'Nova Rota Logística S.A.'
const atlas = 'Atlas Comércio de Alimentos Ltda'
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

function violacoesDaTef(page: Page) {
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: typeof axeCore }
    const { violations } = await axe.run(
      { include: ['main'] },
      { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } },
    )
    return violations.map(({ id, help, nodes }) => ({
      id,
      help,
      alvos: nodes.map((n) => n.target),
    }))
  })
}

async function escolherContaDoGrupo(page: Page) {
  await page.getByRole('combobox', { name: 'Conta do grupo' }).click()
  await page.getByRole('option', { name: /Nova Rota/ }).click()
}

async function confirmarTef(page: Page, centavos: string) {
  await page.getByRole('textbox', { name: 'Valor da transferência' }).fill(centavos)
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Confirmar TEF' }).click()
  const token = page.getByRole('dialog', { name: 'Confirme com o token' })
  await token.getByRole('textbox', { name: 'Número 1 de 6' }).fill('123456')
  await token.getByRole('button', { name: 'Autenticar' }).click()
}

async function abrirComprovanteNoPainel(page: Page, contraparte: string) {
  await page.goto(painel)
  const linha = page.getByRole('row').filter({ hasText: contraparte }).filter({ hasText: 'TEF' })
  await linha.getByRole('button', { name: `Ver comprovante de ${contraparte}` }).click()
}

test.describe('H7.3 Transferir por TEF', () => {
  test('H7.3-a mostra o titular da conta do grupo e consulta agência e conta manualmente', async ({
    page,
  }) => {
    await entrarDireto(page, tef)
    await expect(page.getByRole('heading', { name: 'Transferir por TEF' })).toBeVisible()
    await escolherContaDoGrupo(page)
    const quemRecebe = page.getByRole('region', { name: 'Quem recebe' })
    await expect(quemRecebe.getByText(novaRota, { exact: true })).toBeVisible()

    await page.getByRole('radio', { name: 'Agência e conta' }).click()
    await expect(quemRecebe.getByText(novaRota, { exact: true })).toHaveCount(0)
    await page.getByRole('textbox', { name: 'Agência' }).fill('0001')
    const conta = page.getByRole('textbox', { name: 'Conta com dígito' })
    await conta.fill('99999-0')
    await page.getByRole('button', { name: 'Buscar titular' }).click()
    await expect(quemRecebe.getByText('Titular não encontrado')).toBeVisible()
    await conta.fill('87542-0')
    await page.getByRole('button', { name: 'Buscar titular' }).click()
    await expect(quemRecebe.getByText('Oficina Campo Azul', { exact: true })).toBeVisible()

    await page.getByRole('textbox', { name: 'Valor da transferência' }).fill('12000')
    await page.getByRole('button', { name: 'Continuar' }).click()
    const revisao = page.getByRole('region', { name: 'Confira a TEF' })
    await expect(revisao.getByText('Oficina Campo Azul', { exact: true })).toBeVisible()
    await expect(revisao.getByText(atlas, { exact: true })).toBeVisible()
  })

  test('H7.3-b TEF em fim de semana e à noite registra saída e entrada nas contas', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2026-07-18T23:30:00-03:00'))
    await entrarDireto(page, tef)
    await escolherContaDoGrupo(page)
    await confirmarTef(page, '9123')
    await expect(
      page.getByRole('main').getByRole('status').filter({ hasText: 'TEF realizada' }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Ver comprovante' }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
    await expect(page.getByText('Valor enviado', { exact: true })).toBeVisible()
    await expect(page.getByText(/^R\$\s?91,23$/)).toBeVisible()
    await expect(page.getByText(novaRota, { exact: true })).toBeVisible()

    await page.getByRole('button', { name: /^Menu de / }).click()
    await page.getByRole('menuitem', { name: 'Trocar de conta' }).click()
    await page.getByRole('button', { name: /Nova Rota/ }).click()
    await expect(page).toHaveURL(/\/banco$/)
    await abrirComprovanteNoPainel(page, atlas)
    await expect(page.getByText('Valor recebido', { exact: true })).toBeVisible()
    await expect(page.getByText(/^R\$\s?91,23$/)).toBeVisible()
    await expect(page.getByText(atlas, { exact: true })).toBeVisible()
  })

  test('H7.3-c TEF acima da alçada pede aprovação e mantém o saldo disponível', async ({
    page,
  }) => {
    await entrarDireto(page, tef)
    const saldo = page.getByRole('banner').getByText(/^R\$\s?[\d.,]+$/)
    await expect(saldo).toBeVisible()
    const saldoAntes = await saldo.textContent()
    await escolherContaDoGrupo(page)
    await confirmarTef(page, '5000100')

    await expect(
      page.getByRole('main').getByRole('status').filter({ hasText: 'Enviado para aprovação' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ver comprovante' })).toHaveCount(0)
    await expect(saldo).toHaveText(saldoAntes ?? '')

    await page.goto(painel)
    await page.getByRole('button', { name: 'Filtrar', exact: true }).click()
    const filtros = page.getByRole('dialog', { name: 'Filtros' })
    await filtros.getByRole('radio', { name: 'Aguardando aprovação' }).click()
    await filtros.getByRole('button', { name: 'Filtrar', exact: true }).click()
    const pendencia = page.getByRole('row').filter({ hasText: novaRota }).filter({ hasText: 'TEF' })
    await expect(pendencia).toContainText(/50\.001,00/)
  })

  test('interface da TEF acessível e sem rolagem lateral na consulta e na revisão', async ({
    page,
  }) => {
    await entrarDireto(page, tef)
    await escolherContaDoGrupo(page)
    await page.addScriptTag({ path: axePath })
    await semRolagemLateral(page)
    // O avatar da moldura tem um defeito registrado no E3 (WCAG 2.5.3).
    expect(await violacoesDaTef(page)).toEqual([])

    await page.getByRole('textbox', { name: 'Valor da transferência' }).fill('12000')
    await page.getByRole('button', { name: 'Continuar' }).click()
    await expect(page.getByRole('heading', { name: 'Confira a TEF' })).toBeFocused()
    await semRolagemLateral(page)
    expect(await violacoesDaTef(page)).toEqual([])
  })
})
