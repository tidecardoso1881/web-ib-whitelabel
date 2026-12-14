import type { Page } from '@playwright/test'
import { digitarToken, entrarDireto, expect, test } from '../support/fixtures'

const aprovacoes = '/banco/aprovacoes'
const pix = 'Exemplo de Pix enviado'
const ted = 'Exemplo de TED'
const boleto = 'Exemplo de pagamento de boleto'
const lote = 'Exemplo de lote de transferências'
const credito = 'Exemplo de contratação de crédito'

function gerarExemplos(page: Page) {
  return page.getByRole('button', { name: 'Gerar exemplos', exact: true })
}

async function abrirPendencia(page: Page, descricao: string) {
  await page.getByRole('button', { name: `Detalhes de ${descricao}`, exact: true }).click()
  return page.getByRole('dialog', { name: 'Detalhes da pendência' })
}

test.describe('P06b Pendências de exemplo', () => {
  test('P06b-a gera cinco operações variadas por clique a partir do estado vazio e do cabeçalho', async ({
    page,
  }) => {
    await entrarDireto(page, aprovacoes, 'atelie-verde')
    const painel = page.getByRole('tabpanel', { name: 'Transferências e pagamentos' })
    const gerarNoVazio = painel.getByRole('button', { name: 'Gerar exemplos' })
    await expect(painel.getByText('Nada esperando a sua aprovação')).toBeVisible()
    await expect(gerarExemplos(page)).toHaveCount(2)
    await gerarNoVazio.click()
    await expect(page.getByText('5 pendências de exemplo criadas', { exact: true })).toBeVisible()

    const tabela = page.getByRole('table', { name: 'Pendências de aprovação' })
    for (const descricao of [pix, ted, boleto, lote, credito]) {
      const linha = tabela.getByRole('row').filter({ hasText: descricao })
      await expect(linha).toContainText('Rafael Monte das Avelãs')
    }
    await expect(gerarExemplos(page)).toHaveCount(1)
    await gerarExemplos(page).click()
    for (const descricao of [pix, ted, boleto, lote, credito]) {
      await expect(tabela.getByRole('cell', { name: descricao, exact: true })).toHaveCount(2)
    }
  })

  test('P06b-b aprova Pix e lote no Extrato, reprova TED e encaminha crédito às assinaturas', async ({
    page,
  }) => {
    await entrarDireto(page, aprovacoes)
    await gerarExemplos(page).click()

    const detalhePix = await abrirPendencia(page, pix)
    await detalhePix.getByRole('button', { name: 'Aprovar', exact: true }).click()
    await digitarToken(page, '123456')
    await expect(page.getByRole('link', { name: 'Ver comprovante' })).toBeVisible()

    const detalheTed = await abrirPendencia(page, ted)
    await detalheTed.getByRole('button', { name: 'Reprovar', exact: true }).click()
    const reprovacao = page.getByRole('dialog', { name: 'Motivo da reprovação' })
    await reprovacao.getByRole('textbox', { name: 'Motivo' }).fill('Conferência da demonstração')
    await reprovacao.getByRole('button', { name: 'Confirmar reprovação' }).click()
    await expect(page.getByText('Pendência reprovada')).toBeVisible()

    const detalheLote = await abrirPendencia(page, lote)
    await detalheLote.getByRole('button', { name: 'Aprovar', exact: true }).click()
    await digitarToken(page, '123456')
    await page.getByRole('link', { name: 'Ver lançamentos no Extrato' }).click()
    await expect(page.getByRole('row').filter({ hasText: pix })).toHaveCount(1)
    for (const contraparte of [
      'Marcenaria Pinho de Bronze',
      'Papelaria Nuvem de Cedro',
      'Cerâmica Lago de Quartzo',
    ]) {
      await expect(page.getByRole('row').filter({ hasText: contraparte })).toHaveCount(1)
    }
    await expect(page.getByRole('row').filter({ hasText: ted })).toHaveCount(0)

    await page.goto(aprovacoes)
    const detalheCredito = await abrirPendencia(page, credito)
    await detalheCredito.getByRole('button', { name: 'Aprovar', exact: true }).click()
    await digitarToken(page, '123456')
    await page.getByRole('link', { name: 'Ver assinaturas' }).click()
    const ordem = page.getByRole('region', { name: 'Ordem de assinatura' })
    await expect(ordem.getByText('Pendente', { exact: true })).toHaveCount(2)
  })

  test('P06b-c atualiza os contadores da Home e do atalho de Aprovações no Pix', async ({
    page,
  }) => {
    await entrarDireto(page, aprovacoes, 'atelie-verde')
    await page.getByRole('tabpanel').getByRole('button', { name: 'Gerar exemplos' }).click()
    await expect(page.getByText('5 pendências de exemplo criadas', { exact: true })).toBeVisible()
    await page.goto('/banco')
    const widget = page.getByRole('region', { name: 'Aprovações', exact: true })
    const resumo = widget.getByRole('listitem').filter({ hasText: 'Transferências e pagamentos' })
    await expect(resumo).toContainText('4 pendentes')
    const resumoCredito = widget.getByRole('listitem').filter({
      has: page.getByText('Crédito', { exact: true }),
    })
    await expect(resumoCredito).toContainText('1 pendente')
    await page.goto('/banco/pix')
    await expect(page.getByRole('button', { name: 'Aprovações, 5 pendentes' })).toBeVisible()
  })

  test('P06b-c esconde as duas ações quando o recurso de exemplos está bloqueado', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'ib:recursos-config',
        JSON.stringify({ versao: 1, bloqueados: ['aprovacoes.exemplos'] }),
      )
    })
    await entrarDireto(page, aprovacoes, 'atelie-verde')
    await expect(page.getByText('Nada esperando a sua aprovação')).toBeVisible()
    await expect(gerarExemplos(page)).toHaveCount(0)
  })
})
