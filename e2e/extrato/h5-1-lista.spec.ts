import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const EXTRATO = '/banco/extrato'
const HOJE = '12/12/2026'

test.describe('H5.1 Lista de movimentações', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-12T15:00:00Z'))
  })

  test('H5.1-a mostra saldo e últimos 30 dias em ordem decrescente, com saldo por dia', async ({
    page,
  }) => {
    await entrarDireto(page, EXTRATO)

    await expect(page.getByRole('region', { name: 'Saldo atual e período' })).toHaveCount(0)
    const periodo = page.getByRole('button', { name: /^Últimos 30 dias/ })
    const cabecalho = page.getByRole('banner')
    await expect(periodo.getByText(`13/11/2026 a ${HOJE}`)).toBeVisible()
    await expect(cabecalho.getByText(/R\$\s*248\.930,15/)).toBeVisible()

    const tabelas = page.getByRole('table', { name: /^Movimentações de / })
    await expect(tabelas.nth(0)).toHaveAccessibleName(`Movimentações de ${HOJE}`)
    await expect(tabelas.nth(1)).toHaveAccessibleName('Movimentações de 11/12/2026')
    const hoje = page.getByRole('region', { name: /12 dezembro de 2026/ })
    const ontem = page.getByRole('region', { name: /11 dezembro de 2026/ })
    await expect(hoje.getByText('Saldo do dia')).toBeVisible()
    await expect(hoje.getByText(/R\$\s*248\.930,15/)).toBeVisible()
    await expect(ontem.getByText('Saldo do dia')).toBeVisible()
    await expect(ontem.getByText(/R\$\s*256\.680,15/)).toBeVisible()
    await semRolagemLateral(page)
  })

  test('H5.1-b exibe dados e sinais nas linhas, com agendados acima dos efetivados', async ({
    page,
  }) => {
    await entrarDireto(page, EXTRATO)

    const futuros = page.getByRole('region', { name: 'Futuros', exact: true })
    await expect(futuros.getByRole('heading', { name: 'Futuros' })).toBeVisible()
    const tabelas = page.getByRole('region', { name: 'Movimentações' }).getByRole('table')
    await expect(tabelas.first()).toHaveAccessibleName('Lançamentos futuros')
    const agendados = futuros.getByRole('row', { name: /Pix agendado.*Agendado/ })
    await expect(agendados.first()).toBeVisible()
    await expect(agendados.first().getByRole('cell', { name: 'Pix', exact: true })).toBeVisible()

    const hoje = page.getByRole('table', { name: `Movimentações de ${HOJE}` })
    const pagamento = hoje.getByRole('row', { name: /Fornecedor Alfa Ltda/ })
    await expect(pagamento.getByRole('cell', { name: '00:00' })).toBeVisible()
    await expect(pagamento.getByText('TED enviada', { exact: true })).toBeVisible()
    await expect(pagamento.getByRole('cell', { name: 'TED', exact: true })).toBeVisible()
    await expect(pagamento.getByRole('cell', { name: /-R\$\s*5\.200,00/ })).toBeVisible()
    const recebimento = hoje.getByRole('row', { name: /Comercial Sol Ltda/ })
    await expect(recebimento.getByRole('cell', { name: /\+\s*R\$\s*3\.450,00/ })).toBeVisible()

    // O rótulo visível do avatar já foi reportado na regressão do portal.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('H5.1-c traz o Pix recém-enviado ao topo ao voltar pelo menu', async ({ page }) => {
    await entrarDireto(page, EXTRATO)
    await expect(page.getByRole('table', { name: `Movimentações de ${HOJE}` })).toBeVisible()

    const menu = page.getByRole('navigation', { name: 'Menu principal' })
    await menu.getByRole('button', { name: 'Pix', exact: true }).click()
    await page.getByRole('button', { name: 'Enviar Pix', exact: true }).click()
    await page
      .getByRole('textbox', { name: 'Chave Pix', exact: true })
      .fill('financeiro@exemplo.com.br')
    await page.getByRole('textbox', { name: 'Valor', exact: true }).fill('15000')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByRole('button', { name: 'Confirmar Pix', exact: true }).click()

    const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
    const digito = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
    for (let i = 0; i < 6; i++) await digito.click()
    await senha.getByRole('button', { name: 'Confirmar', exact: true }).click()
    await digitarToken(page, '123456')
    await expect(page.getByRole('region', { name: 'Pix enviado', exact: true })).toBeVisible()
    await menu.getByRole('button', { name: 'Extrato', exact: true }).click()

    const linha = page
      .getByRole('table', { name: `Movimentações de ${HOJE}` })
      .getByRole('row')
      .nth(1)
    await expect(linha).toContainText('Pix enviado')
    await expect(linha.getByRole('cell', { name: /-R\$\s*150,00/ })).toBeVisible()
    const saldo = page.getByRole('banner')
    await expect(saldo.getByText(/R\$\s*248\.780,15/)).toBeVisible()
  })

  test('H5.1-d oculta o saldo, os saldos diários e todos os valores da lista', async ({ page }) => {
    await entrarDireto(page, EXTRATO)
    const cabecalho = page.getByRole('banner')
    const lista = page.getByRole('region', { name: 'Movimentações' })
    await expect(cabecalho.getByText(/R\$\s*248\.930,15/)).toBeVisible()

    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await expect(cabecalho.getByText('R$ •••')).toBeVisible()
    await expect(lista.getByText('R$ •••').first()).toBeVisible()
    await expect(lista.getByText(/R\$\s*\d/)).toHaveCount(0)
    await page.getByRole('button', { name: 'Mostrar valores' }).click()
    await expect(cabecalho.getByText(/R\$\s*248\.930,15/)).toBeVisible()
  })

  test('H5.1-e carrega mais de 50 lançamentos preservando as primeiras linhas', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const dados = Array.from({ length: 60 }, (_, i) => ({
        id: `l-teste-${i + 1}`,
        data: new Date(Date.parse('2026-12-12T14:59:00Z') - i * 60_000).toISOString(),
        canal: 'TEF',
        tipo: 'TEF recebida',
        contraparte: `Complemento de extrato ${i + 1}`,
        valor: 35.1,
        status: 'efetivado',
      }))
      localStorage.setItem('ib:lancamentos:atlas', JSON.stringify({ v: 1, data: dados }))
    })
    await entrarDireto(page, EXTRATO)

    const lista = page.getByRole('region', { name: 'Movimentações' })
    await expect(lista.getByText(/^50 de \d+ lançamentos$/)).toBeVisible()
    const primeiro = lista.getByText('Complemento de extrato 1', { exact: true })
    const depois = lista.getByText('Complemento de extrato 60', { exact: true })
    await expect(primeiro).toBeVisible()
    await expect(depois).toHaveCount(0)
    await lista.getByRole('button', { name: 'Carregar mais' }).click()
    await expect(depois).toBeVisible()
    await expect(primeiro).toBeVisible()
  })
})
