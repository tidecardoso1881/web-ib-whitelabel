import type { Page } from '@playwright/test'
import type { Pendencia } from '../../src/servicos/contratos/aprovacoes'
import { digitarToken, entrarDireto, expect, semRolagemLateral, test } from '../support/fixtures'

const pagina = '/banco/aprovacoes'
const aprovada = 'Compra de matéria-prima'
const reprovada = 'Repasse entre contas'
const motivo = 'O repasse já foi solicitado.'

const base: Pendencia = {
  id: 'historico-aprovada',
  tipo: 'TED',
  descricao: aprovada,
  valor: 54_600,
  criadaPor: 'Rafaela Monte Claro',
  criadaEm: '2026-12-01T15:00:00Z',
  status: 'aprovada',
  decididaPor: 'Célia Vale Verde',
  decididaEm: '2026-12-10T15:30:00Z',
  lancamento: {
    data: '2026-12-01T15:00:00Z',
    canal: 'TED',
    tipo: aprovada,
    contraparte: 'Fiação Estrela do Campo',
    valor: -54_600,
  },
}

async function abrirHistorico(page: Page) {
  await page.getByRole('tab', { name: 'Histórico', exact: true }).click()
  return page.getByRole('tabpanel', { name: 'Histórico' })
}

test('H9.5-a mostra decisão, responsável, data e motivo e combina os filtros', async ({ page }) => {
  const registros: Pendencia[] = [
    base,
    {
      ...base,
      id: 'historico-reprovada',
      descricao: reprovada,
      status: 'reprovada',
      decididaPor: 'Gil Melo',
      decididaEm: '2026-12-12T23:25:00-03:00',
      motivo,
    },
    { ...base, id: 'historico-pendente', descricao: 'Operação aguardando', status: 'pendente' },
  ]
  await page.addInitScript((data) => {
    localStorage.setItem('ib:aprovacoes:atlas', JSON.stringify({ v: 1, data }))
  }, registros)
  await entrarDireto(page, pagina)
  const painel = await abrirHistorico(page)
  const tabela = painel.getByRole('table', { name: 'Histórico de aprovações' })
  const aprovacao = tabela.getByRole('row', { name: new RegExp(aprovada) })
  const reprovacao = tabela.getByRole('row', { name: new RegExp(reprovada) })
  await expect(aprovacao).toContainText('Aprovada')
  await expect(aprovacao).toContainText('Célia Vale Verde')
  await expect(aprovacao).toContainText('10/12/2026')
  await expect(aprovacao).toContainText('12:30')
  await expect(reprovacao).toContainText('Reprovada')
  await expect(reprovacao).toContainText('Gil Melo')
  await expect(reprovacao).toContainText('12/12/2026')
  await expect(reprovacao).toContainText('23:25')
  await expect(reprovacao).toContainText(motivo)
  await expect(tabela.getByText('Operação aguardando')).toHaveCount(0)
  await semRolagemLateral(page)

  await page.getByRole('button', { name: 'Ocultar valores' }).click()
  await expect(reprovacao.getByLabel('Valor oculto')).toBeVisible()
  await expect(aprovacao.getByLabel('Valor oculto')).toBeVisible()

  const filtros = page.getByRole('dialog', { name: 'Filtros' })
  await painel.getByRole('button', { name: /^Filtrar/ }).click()
  await filtros.getByRole('radio', { name: 'Aprovadas', exact: true }).click()
  await filtros.getByRole('button', { name: 'Filtrar', exact: true }).click()
  await expect(aprovacao).toBeVisible()
  await expect(reprovacao).toHaveCount(0)

  await painel.getByRole('button', { name: /^Filtrar/ }).click()
  await filtros.getByLabel('Início', { exact: true }).fill('12122026')
  await filtros.getByLabel('Fim', { exact: true }).fill('12122026')
  await filtros.getByRole('button', { name: 'Filtrar', exact: true }).click()
  await expect(painel.getByText('Nenhuma decisão encontrada')).toBeVisible()

  await painel.getByRole('button', { name: /^Filtrar/ }).click()
  await filtros.getByRole('radio', { name: 'Todas', exact: true }).click()
  await filtros.getByRole('button', { name: 'Filtrar', exact: true }).click()
  await expect(reprovacao).toBeVisible()
  await expect(aprovacao).toHaveCount(0)
})

test('H9.5-b coloca a última aprovação e a última reprovação no topo ao abrir o histórico', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-12T15:00:00Z'))
  await entrarDireto(page, pagina)
  const detalhe = page.getByRole('dialog', { name: 'Detalhes da pendência' })
  await page.getByRole('button', { name: `Detalhes de ${aprovada}` }).click()
  await detalhe.getByRole('button', { name: 'Aprovar', exact: true }).click()
  await digitarToken(page, '123456')
  await expect(page.getByRole('link', { name: 'Ver comprovante' })).toBeVisible()

  const painel = await abrirHistorico(page)
  const primeiro = painel.getByRole('table').getByRole('row').nth(1)
  await expect(primeiro).toContainText(aprovada)
  await expect(primeiro).toContainText('Aprovada')

  await page.getByRole('tab', { name: 'Transferências e pagamentos' }).click()
  await page.clock.setFixedTime(new Date('2026-12-12T15:02:00Z'))
  await page.getByRole('button', { name: `Detalhes de ${reprovada}` }).click()
  await detalhe.getByRole('button', { name: 'Reprovar', exact: true }).click()
  const confirmar = page.getByRole('dialog', { name: 'Motivo da reprovação' })
  await confirmar.getByRole('textbox', { name: 'Motivo', exact: true }).fill(motivo)
  await confirmar.getByRole('button', { name: 'Confirmar reprovação' }).click()
  await expect(confirmar).toBeHidden()
  await abrirHistorico(page)
  await expect(primeiro).toContainText(reprovada)
  await expect(primeiro).toContainText('Reprovada')
  await expect(primeiro).toContainText(motivo)
})
