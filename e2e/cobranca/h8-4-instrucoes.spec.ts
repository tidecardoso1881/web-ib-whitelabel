import { entrarDireto, expect, semRolagemLateral, test } from '../support/fixtures'

test('H8.4-a orienta sobre o prazo de protesto e encaminha instruções do operador para Aprovações', async ({
  page,
}) => {
  const boletoId = 'atlas-boleto-13'
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00Z'))
  await page.addInitScript(() => {
    const chave = 'ib:acessos:atlas'
    if (localStorage.getItem(chave)) return
    localStorage.setItem(
      chave,
      JSON.stringify({
        v: 1,
        data: {
          usuarios: [
            {
              id: 'usuario-demo',
              nome: 'Cecília Vale do Cedro',
              email: 'cecilia@example.test',
              cpfMascarado: '***.456.789-**',
              perfil: 'operador',
              alcada: 25_000,
              status: 'ativo',
              criadoEm: '2026-01-02T15:00:00.000Z',
            },
          ],
          historico: [],
        },
      }),
    )
  })
  await entrarDireto(page, `/banco/cobranca/gestao/${boletoId}`)
  const detalhe = page.getByRole('dialog', { name: 'Detalhes do boleto' })
  await expect(detalhe.getByText('Vencido', { exact: true })).toBeVisible()
  await page.clock.setFixedTime(new Date('2026-12-06T15:00:00Z'))
  await detalhe.getByRole('button', { name: 'Instruções', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Instruções de cobrança' })).toBeVisible()
  await expect(
    page.getByText('Protesto disponível após 5 dias de atraso', { exact: false }),
  ).toBeVisible()
  await page.getByRole('combobox', { name: 'Instrução' }).click()
  await expect(page.getByRole('option', { name: 'Protestar' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00Z'))
  await page.reload()
  await semRolagemLateral(page)

  const opcoes = ['Protestar', 'Negativar', 'Conceder abatimento', 'Alterar vencimento']
  for (const opcao of opcoes) {
    await page.getByRole('combobox', { name: 'Instrução' }).click()
    await page.getByRole('option', { name: opcao, exact: true }).click()
    if (opcao === 'Conceder abatimento') {
      await page.getByRole('textbox', { name: 'Valor do abatimento' }).fill('10,00')
    }
    if (opcao === 'Alterar vencimento') {
      await page.getByRole('textbox', { name: 'Novo vencimento' }).fill('11122026')
    }
    await page.getByRole('button', { name: 'Revisar' }).click()
    const dialogo = page.getByRole('alertdialog', { name: `Confirmar instrução: ${opcao}` })
    await dialogo.getByRole('button', { name: 'Confirmar', exact: true }).click()
    await expect(
      page.getByRole('status').filter({ hasText: 'Instrução enviada para Aprovações' }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Voltar para o boleto' }).click()
    await expect(detalhe.getByText('Vencido', { exact: true })).toBeVisible()
    await detalhe.getByRole('button', { name: 'Instruções', exact: true }).click()
  }

  const pendencias = await page.evaluate((id) => {
    const salvo = localStorage.getItem('ib:aprovacoes:atlas')
    const estado = JSON.parse(salvo ?? '{"data":[]}') as {
      data: {
        tipo: string
        descricao: string
        status: string
        lancamento: { origem?: { id: string } }
      }[]
    }
    return estado.data
      .filter(
        ({ tipo, status, lancamento }) =>
          tipo === 'Instrução de cobrança' && status === 'pendente' && lancamento.origem?.id === id,
      )
      .map(({ descricao }) => descricao.split(' · ')[0])
  }, boletoId)
  expect(pendencias).toHaveLength(4)
  expect(pendencias).toEqual(
    expect.arrayContaining(['Protesto', 'Negativação', 'Abatimento', 'Alteração de vencimento']),
  )
})

test('H8.4-b confirma a troca de cedente para os boletos selecionados na gestão', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00Z'))
  await entrarDireto(page, '/banco/cobranca/gestao')
  await page.getByRole('tab', { name: /A vencer/ }).click()
  const linhas = page
    .getByRole('table', { name: 'Boletos da conta' })
    .getByRole('row')
    .filter({ has: page.getByText('A vencer', { exact: true }) })
  await linhas.nth(0).getByRole('checkbox').check()
  await linhas.nth(1).getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Trocar cedente', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Trocar cedente' })).toBeVisible()
  const selecionados = page.getByRole('list', { name: 'Boletos selecionados' })
  await expect(selecionados.getByRole('listitem')).toHaveCount(2)
  const cedentes = ['Faturamento principal', 'Unidade Vale do Ipê', 'Unidade Pátio das Nuvens']
  const textosSelecionados = await selecionados.getByRole('listitem').allTextContents()
  const novoCedente = cedentes.find((nome) =>
    textosSelecionados.every((texto) => !texto.includes(nome)),
  )
  if (!novoCedente) throw new Error('O lote deve ter um cedente novo disponível.')
  await page.getByRole('combobox', { name: 'Novo cedente' }).click()
  await page.getByRole('option', { name: novoCedente }).click()
  await page.getByRole('button', { name: 'Revisar' }).click()
  const confirmacao = page.getByRole('alertdialog', { name: 'Confirmar troca de cedente' })
  await expect(confirmacao.getByText('2 boletos selecionados.')).toBeVisible()
  await confirmacao.getByRole('button', { name: 'Não, voltar' }).click()
  await expect(selecionados.getByText(novoCedente, { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Revisar' }).click()
  await confirmacao.getByRole('button', { name: 'Confirmar', exact: true }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Cedente alterado em 2 boletos' }),
  ).toBeVisible()
  await expect(selecionados.getByText(novoCedente, { exact: true })).toHaveCount(2)
  await page.reload()
  await expect(selecionados.getByText(novoCedente, { exact: true })).toHaveCount(2)
  await semRolagemLateral(page)
})
