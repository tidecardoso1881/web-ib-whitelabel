import type { Page } from '@playwright/test'
import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

/**
 * H6.9 Pix agendado (aberto pelo atalho "Pix automático"). Critérios em
 * gestao-projeto/produto/epicos/E06-pix.md. Dados fictícios da conta Atlas:
 * 4 agendamentos (1 semanal, 2 mensais, 1 único).
 */

const URL = '/banco/pix/agendado'

/** Data de hoje + n dias, como a pessoa digita (ddmmaaaa) e como a tela mostra. */
function dia(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  const br = d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
  return { br, digitos: br.replace(/\D/g, '') }
}

async function confirmarComSenhaEToken(page: Page) {
  const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await senha.getByRole('button', { name: 'Confirmar' }).click()
  await digitarToken(page, '123456')
}

const tabelaAgendados = (page: Page) =>
  page.getByRole('table', { name: /Pix agendados, do mais próximo/ })

test.describe('H6.9 Pix agendado', () => {
  test('H6.9-a lista os agendamentos ativos do mais próximo ao mais distante, com total', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('heading', { level: 1, name: 'Pix agendado' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText('Pix')
    const linhas = tabelaAgendados(page).getByRole('row')
    await expect(linhas).toHaveCount(5) // cabeçalho + 4
    const datas = await linhas.locator('td:nth-child(2)').allInnerTexts()
    const iso = datas.map((t) => t.split('/').reverse().join('-'))
    expect(iso).toEqual([...iso].sort())
    for (const r of ['Semanal', 'Mensal', 'Única'])
      await expect(tabelaAgendados(page).getByText(r).first()).toBeVisible()
    await expect(page.getByText('Total dos próximos 30 dias')).toBeVisible()
    await semRolagemLateral(page)
  })

  test('H6.9-a o atalho "Pix automático" da tela inicial abre o Pix agendado', async ({ page }) => {
    await entrarDireto(page, '/banco/pix')
    await page.getByRole('button', { name: /^Pix automático/ }).click()
    await expect(page).toHaveURL(/\/banco\/pix\/agendado$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Pix agendado' })).toBeVisible()
  })

  test('H6.9-b agenda um Pix por chave, com senha e token, e ele aparece na lista e na tela inicial', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    await page.getByRole('button', { name: 'Agendar Pix' }).first().click()
    const painel = page.getByRole('dialog', { name: 'Agendar Pix' })
    await painel.getByRole('radio', { name: 'Uma chave Pix' }).check()
    await painel.getByRole('textbox', { name: 'Chave Pix' }).fill('rafael.costa@exemplo.com.br')
    await expect(painel.getByText(/Rafael Moreira Costa/)).toBeVisible()
    await painel.getByRole('textbox', { name: 'Valor' }).fill('98765')
    await painel.getByRole('radio', { name: 'Semanal' }).check()
    const { br, digitos } = dia(6)
    await painel.getByRole('textbox', { name: 'Primeiro envio' }).fill(digitos)
    await painel.getByRole('button', { name: 'Continuar' }).click()
    await expect(painel.getByRole('heading', { name: 'Revise o agendamento' })).toBeVisible()
    await painel.getByRole('button', { name: 'Confirmar agendamento' }).click()
    await confirmarComSenhaEToken(page)

    await expect(painel).toBeHidden()
    const linha = tabelaAgendados(page).getByRole('row', { name: /Rafael Moreira Costa/ })
    await expect(linha).toContainText(br)
    await expect(linha).toContainText('R$ 987,65')

    await page.getByRole('link', { name: 'Pix', exact: true }).click()
    await expect(
      page.getByRole('button', { name: 'Pix automático, 4 recorrências ativas' }),
    ).toBeVisible()
  })

  test('H6.9-b data de hoje é recusada', async ({ page }) => {
    await entrarDireto(page, URL)
    await page.getByRole('button', { name: 'Agendar Pix' }).first().click()
    const painel = page.getByRole('dialog', { name: 'Agendar Pix' })
    await painel.getByRole('combobox', { name: 'Contato' }).click()
    await painel.getByRole('option', { name: 'Clínica Vida Plena' }).click()
    await painel.getByRole('textbox', { name: 'Valor' }).fill('1000')
    await painel.getByRole('textbox', { name: 'Data do envio' }).fill(dia(0).digitos)
    await painel.getByRole('button', { name: 'Continuar' }).click()
    await expect(painel.getByText(/Data passada ou de hoje/)).toBeVisible()
    await expect(painel.getByRole('heading', { name: 'Revise o agendamento' })).toBeHidden()
  })

  test('H6.9-c nos detalhes, cancela só o próximo envio da recorrência', async ({ page }) => {
    await entrarDireto(page, URL)
    const linha = tabelaAgendados(page).getByRole('row', { name: /Larissa Almeida Oliveira/ })
    const antes = await linha.locator('td:nth-child(2)').innerText()
    await linha.getByRole('button', { name: /Ver detalhes/ }).click()
    const painel = page.getByRole('dialog', { name: 'Detalhes do Pix agendado' })
    await expect(painel.getByRole('heading', { name: 'Próximos envios' })).toBeVisible()
    await painel.getByRole('button', { name: 'Cancelar este envio' }).click()
    const confirma = page.getByRole('alertdialog', { name: 'Cancelar só este envio?' })
    await confirma.getByRole('button', { name: 'Sim, cancelar' }).click()
    await expect(painel).toContainText('Agendado')
    await painel.getByRole('button', { name: 'Fechar painel' }).click()
    await expect(linha.locator('td:nth-child(2)')).not.toHaveText(antes)
  })

  test('H6.9-c cancela a recorrência inteira, com confirmação', async ({ page }) => {
    await entrarDireto(page, URL)
    const linha = tabelaAgendados(page).getByRole('row', { name: /Clínica Vida Plena/ })
    await linha.getByRole('button', { name: /Ver detalhes/ }).click()
    const painel = page.getByRole('dialog', { name: 'Detalhes do Pix agendado' })
    await painel.getByRole('button', { name: 'Cancelar recorrência' }).click()
    const confirma = page.getByRole('alertdialog', { name: 'Cancelar a recorrência inteira?' })
    await confirma.getByRole('button', { name: 'Sim, cancelar todos' }).click()
    await expect(painel).toBeHidden()
    await expect(linha).toBeHidden()
  })

  test('H6.9-d sem agendamentos mostra "Nenhum Pix agendado" e o botão para agendar', async ({
    page,
  }) => {
    await entrarDireto(page, URL)
    for (const nome of [
      'Larissa Almeida Oliveira',
      'Clínica Vida Plena',
      'Bella Vista Tecnologia',
      'Café do Vale',
    ]) {
      await tabelaAgendados(page)
        .getByRole('row', { name: new RegExp(nome) })
        .getByRole('button', { name: /Ver detalhes/ })
        .click()
      const painel = page.getByRole('dialog', { name: 'Detalhes do Pix agendado' })
      const recorrencia = painel.getByRole('button', { name: 'Cancelar recorrência' })
      if (await recorrencia.isVisible()) {
        await recorrencia.click()
        await page.getByRole('button', { name: 'Sim, cancelar todos' }).click()
      } else {
        await painel.getByRole('button', { name: 'Cancelar agendamento' }).click()
        await page.getByRole('button', { name: 'Sim, cancelar' }).click()
      }
      await expect(painel).toBeHidden()
    }
    const aba = page.getByRole('tabpanel', { name: /Agendados/ })
    await expect(aba.getByText('Nenhum Pix agendado')).toBeVisible()
    await expect(aba.getByRole('button', { name: 'Agendar Pix' })).toBeVisible()
  })

  test('H6.9-e as abas Agendados e Cancelados mostram só os daquele tipo', async ({ page }) => {
    await entrarDireto(page, URL)
    await expect(page.getByRole('tab', { name: /Cancelados/ })).toContainText('0')
    await tabelaAgendados(page)
      .getByRole('row', { name: /Café do Vale/ })
      .getByRole('button', { name: /Ver detalhes/ })
      .click()
    await page.getByRole('button', { name: 'Cancelar agendamento' }).click()
    await page.getByRole('button', { name: 'Sim, cancelar' }).click()

    await page.getByRole('tab', { name: /Cancelados/ }).click()
    const cancelados = page.getByRole('tabpanel', { name: /Cancelados/ })
    await expect(cancelados.getByRole('row')).toHaveCount(2)
    await expect(cancelados.getByText(/Café do Vale/)).toBeVisible()
    await page.getByRole('tab', { name: /Agendados/ }).click()
    await expect(tabelaAgendados(page).getByText(/Café do Vale/)).toBeHidden()
  })

  test('H6.9-f edita o valor de um agendamento com senha e token', async ({ page }) => {
    await entrarDireto(page, URL)
    const linha = tabelaAgendados(page).getByRole('row', { name: /Bella Vista Tecnologia/ })
    await linha.getByRole('button', { name: /Ver detalhes/ }).click()
    await page
      .getByRole('dialog', { name: 'Detalhes do Pix agendado' })
      .getByRole('button', { name: 'Editar' })
      .click()
    const painel = page.getByRole('dialog', { name: 'Editar agendamento' })
    await painel.getByRole('textbox', { name: 'Valor' }).fill('210000')
    await painel.getByRole('button', { name: 'Continuar' }).click()
    await painel.getByRole('button', { name: 'Confirmar alteração' }).click()
    await confirmarComSenhaEToken(page)
    await expect(painel).toBeHidden()
    await expect(linha).toContainText('R$ 2.100,00')
  })

  test('H6.9 acessibilidade da lista, do formulário e dos detalhes', async ({ page }) => {
    // label-content-name-mismatch: botão do avatar ("MD" x "Menu de Marina Duarte"), achado
    // aberto do QA no portal (mesma exceção de e2e/regressao/e03-estrutura.spec.ts).
    const a11y = () => violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])
    await entrarDireto(page, URL)
    await expect(tabelaAgendados(page)).toBeVisible()
    expect(await a11y()).toEqual([])
    await page.getByRole('button', { name: 'Agendar Pix' }).first().click()
    await expect(page.getByRole('dialog', { name: 'Agendar Pix' })).toBeVisible()
    expect(await a11y()).toEqual([])
    await page.keyboard.press('Escape')
    await tabelaAgendados(page)
      .getByRole('button', { name: /Ver detalhes/ })
      .first()
      .click()
    await expect(page.getByRole('dialog', { name: 'Detalhes do Pix agendado' })).toBeVisible()
    expect(await a11y()).toEqual([])
  })
})
