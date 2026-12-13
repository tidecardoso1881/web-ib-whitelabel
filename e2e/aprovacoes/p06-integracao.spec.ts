import { digitarToken, entrarDireto, expect, test } from '../support/fixtures'

test('P00b bloquear Aprovações protege a rota direta', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'ib:recursos-config',
      JSON.stringify({ versao: 1, bloqueados: ['aprovacoes'] }),
    )
  })
  await entrarDireto(page, '/banco/aprovacoes')
  await expect(page.getByRole('heading', { name: 'Disponível na versão completa' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Histórico' })).toHaveCount(0)
})

test('P03 uma TEF do grupo aprovada aparece como saída e entrada nas respectivas contas', async ({
  page,
}) => {
  await entrarDireto(page, '/banco/transferencias/tef')
  await page.getByRole('combobox', { name: 'Conta do grupo' }).click()
  await page.getByRole('option', { name: /Nova Rota/ }).click()
  await page.getByRole('textbox', { name: 'Valor da transferência' }).fill('5000100')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Confirmar TEF' }).click()
  const token = page.getByRole('dialog', { name: 'Confirme com o token' })
  await token.getByRole('textbox', { name: 'Número 1 de 6' }).fill('123456')
  await token.getByRole('button', { name: 'Autenticar' }).click()
  await expect(page.getByRole('main').getByText('Enviado para aprovação')).toBeVisible()

  await page.goto('/banco/aprovacoes')
  await page
    .getByRole('button', { name: 'Detalhes de Transferência entre contas', exact: true })
    .click()
  const detalhe = page.getByRole('dialog', { name: 'Detalhes da pendência' })
  await expect(detalhe.getByText('Nova Rota Logística S.A.')).toBeVisible()
  await detalhe.getByRole('button', { name: 'Aprovar', exact: true }).click()
  await digitarToken(page, '123456')
  await expect(
    page.getByRole('button', { name: 'Detalhes de Transferência entre contas' }),
  ).toHaveCount(0)
  const link = page.getByRole('link', { name: 'Ver comprovante' })
  await expect(link).toBeVisible()
  const comprovante = await link.getAttribute('href')
  if (!comprovante) throw new Error('Comprovante sem endereço.')
  await link.click()
  await expect(page.getByText('Valor enviado', { exact: true })).toBeVisible()
  await expect(page.getByRole('banner').getByText(/198\.929,15/)).toBeVisible()

  await page.getByRole('button', { name: /^Menu de / }).click()
  await page.getByRole('menuitem', { name: 'Trocar de conta' }).click()
  await page.getByRole('button', { name: /Nova Rota/ }).click()
  await expect(page).toHaveURL(/\/banco$/)
  await expect(page.getByRole('banner').getByText(/1\.132\.418,90/)).toBeVisible()
  await page.goto(comprovante)
  const recibo = page.getByRole('article')
  await expect(recibo.getByText('Valor recebido', { exact: true })).toBeVisible()
  await expect(recibo.getByText(/^R\$\s?50\.001,00$/)).toBeVisible()
  await expect(recibo.getByText('Atlas Comércio de Alimentos Ltda', { exact: true })).toBeVisible()
})

test('P03 ao virar o horário-limite durante o token da TED, pede revisão com a nova data', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-11T16:59:00-03:00'))
  await entrarDireto(page, '/banco/transferencias/ted')
  await page.getByRole('button', { name: 'Selecionar um favorecido cadastrado' }).click()
  await page.getByRole('combobox', { name: 'Favorecido', exact: true }).fill('Livraria')
  await page.getByRole('option', { name: 'Livraria Serra de Vidro' }).click()
  await page.getByRole('textbox', { name: 'Valor', exact: true }).fill('1250')
  await page.getByRole('textbox', { name: 'Finalidade', exact: true }).fill('Compra de envelopes')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar TED' }).click()
  const token = page.getByRole('dialog', { name: 'Confirme com o token' })
  await page.clock.setFixedTime(new Date('2026-12-11T17:01:00-03:00'))
  await token.getByRole('textbox', { name: 'Número 1 de 6' }).fill('123456')
  await token.getByRole('button', { name: 'Autenticar' }).click()

  const revisao = page.getByRole('region', { name: 'Confira os dados da TED' })
  await expect(revisao.getByRole('alert')).toContainText('A TED passou para o próximo dia útil')
  await expect(revisao.getByText('14/12/2026', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver comprovante' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Confirmar TED' }).click()
  await token.getByRole('textbox', { name: 'Número 1 de 6' }).fill('123456')
  await token.getByRole('button', { name: 'Autenticar' }).click()
  await expect(page.getByRole('main').getByText('TED agendada')).toBeVisible()
})

test('P02b a devolução acima da alçada aparece no Extrato Pix e reduz o disponível após aprovação', async ({
  page,
}) => {
  const id = 'pix-recebido-p06'
  const contraparte = 'Estúdio Campo de Nuvens'
  await page.addInitScript(
    ({ id, contraparte }) => {
      if (localStorage.getItem('ib:pix:atlas')) return
      const transacao = {
        id,
        direcao: 'recebido',
        contraparte,
        valor: 60_000,
        data: new Date().toISOString(),
        descricao: 'Recebimento de teste',
        endToEndId: 'E0000000020261213000000000000001',
        status: 'concluido',
      }
      localStorage.setItem(
        'ib:pix:atlas',
        JSON.stringify({
          v: 1,
          data: {
            transacoes: [transacao],
            chaves: [],
            contatos: [],
            agendamentos: [],
            cobrancas: [],
            aprovacoesPendentes: 0,
          },
        }),
      )
      const limite = {
        total: 100_000,
        disponivel: 100_000,
        cadastrados: 100_000,
        naoCadastrados: 100_000,
      }
      const tipos = Object.fromEntries(
        ['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras'].map((tipo) => [
          tipo,
          { pj: limite, pf: limite },
        ]),
      )
      localStorage.setItem(
        'ib:limites:atlas',
        JSON.stringify({ v: 1, data: { periodo: 'Diário', tipos, horarios: [] } }),
      )
    },
    { id, contraparte },
  )

  const devolver = `/banco/pix/devolver/${id}`
  await entrarDireto(page, devolver)
  const disponivel = page
    .getByText('Disponível para devolver')
    .locator('xpath=following-sibling::dd')
  await expect(disponivel).toHaveText(/60\.000,00/)
  await page.getByRole('radio', { name: 'Parte do valor' }).click()
  await page.getByRole('textbox', { name: 'Valor a devolver' }).fill('5100000')
  await page.getByRole('combobox', { name: 'Motivo' }).click()
  await page.getByRole('option', { name: 'Pagamento em duplicidade' }).click()
  await page.getByRole('button', { name: 'Devolver Pix' }).click()
  const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await senha.getByRole('button', { name: 'Confirmar' }).click()
  await digitarToken(page, '123456')
  await expect(page.getByRole('region', { name: 'Devolução enviada para aprovação' })).toBeVisible()

  await page.getByRole('link', { name: 'Ver Aprovações' }).click()
  await page
    .getByRole('button', { name: `Detalhes de Devolução de Pix para ${contraparte}` })
    .click()
  const painel = page.getByRole('dialog', { name: 'Detalhes da pendência' })
  await expect(painel.getByText('Pagamento em duplicidade', { exact: true })).toBeVisible()
  await painel.getByRole('button', { name: 'Aprovar', exact: true }).click()
  await digitarToken(page, '123456')
  await expect(page.getByRole('link', { name: 'Ver comprovante' })).toBeVisible()

  await page.goto('/banco/pix/extrato')
  const linha = page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: `Ver comprovante: Pix devolvido para ${contraparte}` }),
  })
  await expect(linha).toHaveCount(1)
  await expect(linha).toContainText(/51\.000,00/)
  await page.goto(devolver)
  await expect(disponivel).toHaveText(/9\.000,00/)
})
