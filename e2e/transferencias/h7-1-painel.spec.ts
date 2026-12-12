import type { Page } from '@playwright/test'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const rota = '/banco/transferencias'

async function abrirPainel(page: Page) {
  await page.clock.setFixedTime(new Date('2026-12-09T15:00:00-03:00'))
  await page.addInitScript(() => {
    localStorage.setItem(
      'ib:lancamentos:atlas',
      JSON.stringify({
        v: 1,
        data: [
          {
            id: 'teste-ted-agendada',
            data: '2026-12-10',
            canal: 'TED',
            tipo: 'TED agendada',
            contraparte: 'Estúdio Pedra de Luz',
            valor: -820,
            status: 'futuro',
          },
          {
            id: 'teste-convenio-pago',
            data: '2026-12-09T15:00:00-03:00',
            canal: 'Convênio',
            tipo: 'Conta de serviço paga',
            contraparte: 'Águas de Vila Aurora',
            valor: -400,
            status: 'efetivado',
          },
        ],
      }),
    )
  })
  await entrarDireto(page, rota)
  await expect(page.getByRole('table', { name: 'Transferências e pagamentos' })).toBeVisible()
}

async function filtrarSituacao(page: Page, situacao: string) {
  await page.getByRole('button', { name: /^Filtrar(?: \(1\))?$/ }).click()
  const filtros = page.getByRole('dialog', { name: 'Filtros', exact: true })
  await filtros.getByRole('radio', { name: situacao, exact: true }).click()
  await filtros.getByRole('button', { name: 'Filtrar', exact: true }).click()
  await expect(filtros).toBeHidden()
}

test.describe('H7.1 Painel de transferências e pagamentos', () => {
  test('H7.1-a mostra atalhos, resumo da semana e canais do razão', async ({ page }) => {
    await abrirPainel(page)
    const atalhos = page.getByRole('list', { name: 'Atalhos de transferências e pagamentos' })
    for (const nome of ['TED', 'TEF', 'Pagar boleto', 'Transferir por planilha', 'Favorecidos']) {
      await expect(atalhos.getByRole('button', { name: nome, exact: true })).toBeVisible()
    }
    const resumo = page.getByRole('region', { name: 'Resumo da semana' })
    await expect(resumo.getByText('07/12/2026 a 13/12/2026')).toBeVisible()
    for (const status of ['Enviado', 'Agendado', 'Aguardando aprovação']) {
      await expect(resumo.getByText(status, { exact: true })).toBeVisible()
    }
    await expect(resumo.getByText(/R\$\s*820,00/)).toBeVisible()
    const tabela = page.getByRole('table', { name: 'Transferências e pagamentos' })
    for (const canal of ['TED', 'TEF', 'Boleto', 'Convênio']) {
      await expect(tabela.getByRole('cell', { name: canal, exact: true }).first()).toBeVisible()
    }
    await semRolagemLateral(page)
    // O rótulo visível do avatar já foi reportado na regressão do E3.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H7.1-b filtra por situação e abre o comprovante de uma realizada', async ({ page }) => {
    await abrirPainel(page)
    const tabela = page.getByRole('table', { name: 'Transferências e pagamentos' })

    await filtrarSituacao(page, 'Agendadas')
    await expect(tabela.getByRole('cell', { name: 'Agendada', exact: true })).toHaveCount(1)
    await expect(tabela.getByRole('cell', { name: 'Realizada', exact: true })).toHaveCount(0)
    await expect(tabela.getByRole('button', { name: /^Ver comprovante/ })).toHaveCount(0)

    await filtrarSituacao(page, 'Aguardando aprovação')
    await expect(
      tabela.getByRole('cell', { name: 'Aguardando aprovação', exact: true }).first(),
    ).toBeVisible()
    await expect(tabela.getByRole('cell', { name: 'Agendada', exact: true })).toHaveCount(0)
    await expect(tabela.getByRole('cell', { name: 'Realizada', exact: true })).toHaveCount(0)

    await filtrarSituacao(page, 'Realizadas')
    await expect(tabela.getByRole('cell', { name: 'Agendada', exact: true })).toHaveCount(0)
    await expect(
      tabela.getByRole('cell', { name: 'Aguardando aprovação', exact: true }),
    ).toHaveCount(0)
    await tabela
      .getByRole('button', { name: 'Ver comprovante de Águas de Vila Aurora' })
      .first()
      .click()
    await expect(page).toHaveURL(/\/banco\/comprovante\/teste-convenio-pago$/)
    await expect(page.getByRole('heading', { name: 'Comprovante', exact: true })).toBeVisible()
  })

  test('H7.1-c oculta os valores do resumo e da tabela', async ({ page }) => {
    await abrirPainel(page)
    const painel = page.getByRole('main')
    await expect(painel.getByText(/R\$\s*\d/).first()).toBeVisible()
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(painel.getByText(/R\$\s*\d/)).toHaveCount(0)
    const resumo = page.getByRole('region', { name: 'Resumo da semana' })
    await expect(resumo.getByLabel('Valor oculto')).toHaveCount(3)
    const tabela = page.getByRole('table', { name: 'Transferências e pagamentos' })
    await expect(tabela.getByLabel('Valor oculto').first()).toBeVisible()
  })

  test('H7.1 recuperação quando o serviço de lançamentos falha', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ib:servicos-falha', 'lancamentos'))
    await entrarDireto(page, rota)
    const alerta = page.getByRole('alert').filter({ hasText: 'Não foi possível carregar os dados' })
    await expect(alerta).toBeVisible()
    await page.evaluate(() => localStorage.removeItem('ib:servicos-falha'))
    await alerta.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(alerta).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Resumo da semana' })).toBeVisible()
  })

  test('H7.1 recurso bloqueado exibe a oferta da versão completa', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'ib:recursos-config',
        JSON.stringify({ versao: 1, bloqueados: ['transferencias'] }),
      )
    })
    await entrarDireto(page, rota)
    await expect(page.getByText('Disponível na versão completa', { exact: true })).toBeVisible()
  })
})
