import { readFile } from 'node:fs/promises'
import { findAccount } from '../../src/demo/usuarios'
import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const caminho = '/banco/cobranca/dda'
const oficina = 'Oficina Horizonte de Cedro'
const tecidos = 'Tecidos Campo Sereno'
const equipamentos = 'Equipamentos Serra Azul'
const moeda = /R\$\s*[\d.]+,\d{2}/u

test.describe('H8.11 DDA', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'))
    await entrarDireto(page, caminho)
  })

  test('H8.11-a lista oito boletos, resume por situação e filtra período e situação', async ({
    page,
  }) => {
    const tabela = page.getByRole('table', { name: 'Boletos do DDA' })
    const resumo = page.getByRole('region', { name: 'Resumo por situação' })
    await expect(tabela.getByRole('row')).toHaveCount(9)
    for (const situacao of ['A vencer', 'Vence hoje', 'Vencido', 'Pago']) {
      await expect(resumo.getByText(situacao, { exact: true })).toBeVisible()
      await expect(tabela.getByRole('cell', { name: situacao, exact: true }).first()).toBeVisible()
    }
    for (const coluna of ['Beneficiário', 'Vencimento', 'Valor', 'Situação']) {
      await expect(tabela.getByRole('columnheader', { name: coluna, exact: true })).toBeVisible()
    }
    await expect(resumo.getByText(moeda)).toHaveCount(4)

    const filtrar = page.getByRole('button', { name: 'Filtrar', exact: true })
    await filtrar.click()
    const filtros = page.getByRole('dialog', { name: 'Filtros' })
    await filtros.getByRole('radio', { name: 'A vencer', exact: true }).check()
    await filtros.getByRole('button', { name: 'Filtrar', exact: true }).click()
    await expect(tabela.getByRole('cell', { name: 'A vencer', exact: true })).toHaveCount(3)
    await expect(tabela.getByRole('row')).toHaveCount(4)

    await page.getByRole('button', { name: 'Filtrar (1)', exact: true }).click()
    await filtros.getByRole('textbox', { name: 'Início' }).fill('17/12/2026')
    await filtros.getByRole('textbox', { name: 'Fim' }).fill('17/12/2026')
    await filtros.getByRole('button', { name: 'Filtrar', exact: true }).click()
    await expect(tabela.getByRole('row')).toHaveCount(2)
    await expect(tabela.getByRole('row', { name: new RegExp(oficina) })).toContainText('17/12/2026')
    await expect(page.getByRole('button', { name: 'Filtrar (2)', exact: true })).toBeFocused()
  })

  test('H8.11-b exige token, paga, emite comprovante e lança o débito no extrato', async ({
    page,
  }) => {
    const linha = page.getByRole('row', { name: new RegExp(oficina) })
    const pagar = linha.getByRole('button', { name: `Pagar boleto de ${oficina}` })
    await pagar.click()
    const token = await digitarToken(page, '000000')
    await expect(token.getByRole('alert')).toContainText('Token inválido')
    await token.getByRole('button', { name: 'Cancelar' }).click()
    await expect(pagar).toBeFocused()
    await expect(linha.getByRole('cell', { name: 'A vencer' })).toBeVisible()

    await pagar.click()
    await digitarToken(page, '123456')
    await expect(linha.getByRole('cell', { name: 'Pago', exact: true })).toBeVisible()
    await linha.getByRole('link', { name: `Ver comprovante de ${oficina}` }).click()
    await expect(page.getByRole('heading', { name: 'Comprovante', exact: true })).toBeVisible()
    await expect(page.getByText(oficina, { exact: true })).toBeVisible()
    await expect(page.getByText('Pagamento de boleto DDA', { exact: true })).toBeVisible()

    await page.goto('/banco/extrato')
    const lancamento = page.getByRole('row', { name: new RegExp(oficina) })
    await expect(lancamento).toContainText('Pagamento de boleto DDA')
    await expect(lancamento).toContainText(/-\s*R\$\s*1\.240,50/u)
  })

  test('H8.11-b encaminha o pagamento acima da alçada e reflete a aprovação', async ({ page }) => {
    const linha = page.getByRole('row', { name: new RegExp(equipamentos) })
    await linha.getByRole('button', { name: `Pagar boleto de ${equipamentos}` }).click()
    await digitarToken(page, '123456')
    await expect(linha.getByRole('cell', { name: 'Em aprovação', exact: true })).toBeVisible()
    await expect(linha.getByRole('link', { name: 'Ver comprovante' })).toHaveCount(0)

    await page.goto('/banco/aprovacoes')
    const pendencia = page.getByRole('row', { name: new RegExp(equipamentos) })
    await expect(pendencia.getByRole('cell', { name: 'Boleto', exact: true })).toBeVisible()
    await expect(pendencia).toContainText(/R\$\s*59\.800,00/u)
    await pendencia.getByRole('button', { name: /Detalhes de/i }).click()
    await page
      .getByRole('dialog', { name: 'Detalhes da pendência' })
      .getByRole('button', { name: 'Aprovar', exact: true })
      .click()
    await digitarToken(page, '123456')
    await expect(page.getByRole('status').filter({ hasText: 'Pendência aprovada' })).toBeVisible()

    await page.goto(caminho)
    await expect(linha.getByRole('cell', { name: 'Pago', exact: true })).toBeVisible()
    await expect(
      linha.getByRole('link', { name: `Ver comprovante de ${equipamentos}` }),
    ).toBeVisible()
  })

  test('H8.11-c confirma os dois boletos selecionados com um token e o total', async ({ page }) => {
    const tabela = page.getByRole('table', { name: 'Boletos do DDA' })
    await page.getByRole('button', { name: 'Pagar em lote', exact: true }).click()
    for (const nome of [oficina, tecidos]) {
      await tabela.getByRole('checkbox', { name: `Selecionar boleto de ${nome}` }).check()
    }
    await expect(page.getByText('2 selecionados', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Pagar selecionados', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveAccessibleName(/R\$\s*3\.990,50/u)
    await digitarToken(page, '123456')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    for (const nome of [oficina, tecidos]) {
      const linha = tabela.getByRole('row', { name: new RegExp(nome) })
      await expect(linha.getByRole('cell', { name: 'Pago', exact: true })).toBeVisible()
    }
    await expect(tabela.getByRole('row', { name: new RegExp(equipamentos) })).toContainText(
      'A vencer',
    )
  })

  test('P08b-a recusa o lote inteiro quando o saldo não cobre o total', async ({ page }) => {
    const conta = findAccount('atlas')
    if (!conta) throw new Error('A conta Atlas não foi encontrada.')
    // R$ 3.000,00 cobre cada boleto sozinho, mas não cobre a soma de R$ 3.990,50.
    const razaoAntes = {
      v: 1,
      data: [
        {
          id: 'debito-anterior',
          data: '2026-12-14',
          canal: 'TED',
          tipo: 'Transferência enviada',
          contraparte: 'Estúdio Pedra de Luz',
          valor: 3000 - conta.saldo,
          status: 'efetivado',
        },
      ],
    }
    const chaveRazao = `ib:lancamentos:${conta.id}`
    await page.evaluate(({ chave, dados }) => localStorage.setItem(chave, JSON.stringify(dados)), {
      chave: chaveRazao,
      dados: razaoAntes,
    })

    const tabela = page.getByRole('table', { name: 'Boletos do DDA' })
    await page.getByRole('button', { name: 'Pagar em lote', exact: true }).click()
    for (const nome of [oficina, tecidos]) {
      await tabela.getByRole('checkbox', { name: `Selecionar boleto de ${nome}` }).check()
    }
    const pagar = page.getByRole('button', { name: 'Pagar selecionados', exact: true })
    await pagar.click()
    const token = await digitarToken(page, '123456')
    await expect(token.getByRole('alert')).toHaveText(
      'Saldo insuficiente: o total é R$ 3.990,50 e o saldo da conta não cobre.',
    )
    await token.getByRole('button', { name: 'Cancelar' }).click()
    await expect(pagar).toBeFocused()

    await page.getByRole('button', { name: 'Ocultar valores', exact: true }).click()
    await pagar.click()
    await digitarToken(page, '123456')
    await expect(token.getByRole('alert')).toHaveText(
      'Saldo insuficiente: o saldo da conta não cobre o pagamento.',
    )
    await token.getByRole('button', { name: 'Cancelar' }).click()

    for (const nome of [oficina, tecidos]) {
      const linha = tabela.getByRole('row', { name: new RegExp(nome) })
      await expect(linha.getByRole('cell', { name: 'A vencer', exact: true })).toBeVisible()
    }
    expect(await page.evaluate((chave) => localStorage.getItem(chave), chaveRazao)).toBe(
      JSON.stringify(razaoAntes),
    )
  })

  test('H8.11 respeita Ocultar valores e mantém a tela acessível', async ({ page }) => {
    const tabela = page.getByRole('table', { name: 'Boletos do DDA' })
    const resumo = page.getByRole('region', { name: 'Resumo por situação' })
    await expect(tabela.getByText(moeda)).toHaveCount(8)
    await semRolagemLateral(page)
    // O avatar do cabeçalho tem um achado conhecido de rótulo na regressão do portal.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(tabela.getByLabel('Valor oculto')).toHaveCount(8)
    await expect(resumo.getByLabel('Valor oculto')).toHaveCount(4)

    await page.getByRole('button', { name: 'Configurações', exact: true }).click()
    const baixando = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Baixar tabela', exact: true }).click()
    const download = await baixando
    expect(download.suggestedFilename()).toBe('boletos-dda.csv')
    const csv = await readFile(await download.path(), 'utf8')
    expect(csv).toContain(`"${oficina}";"17/12/2026";"A vencer";"Oculto"`)
    expect(csv).not.toContain('1240,50')

    await page.getByRole('button', { name: `Pagar boleto de ${oficina}` }).click()
    await expect(page.getByRole('dialog')).toHaveAccessibleName(/total oculto/u)
  })
})
