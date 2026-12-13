import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

const rota = '/banco/aprovacoes'
const historias = [
  {
    id: 'H9.2',
    aba: 'Instruções de cobrança',
    descricao: 'Desconto em cobrança',
    contraparte: 'Armazém Colina Branca',
    outraDescricao: 'Troca de cedente do boleto',
    vazio: 'Nenhuma instrução de cobrança pendente',
  },
  {
    id: 'H9.3',
    aba: 'Troca de cedente',
    descricao: 'Troca de cedente do boleto',
    contraparte: 'Papelaria Fio Dourado',
    outraDescricao: 'Desconto em cobrança',
    vazio: 'Nenhuma troca de cedente pendente',
  },
]

for (const historia of historias) {
  const { id, aba, descricao, contraparte, outraDescricao, vazio } = historia

  test.describe(`${id} ${aba}`, () => {
    test(`${id}-a lista o tipo da aba e aprova uma pendência com token`, async ({ page }) => {
      await entrarDireto(page, rota)
      await page.getByRole('tab', { name: aba, exact: true }).click()
      const lista = page.getByRole('table', { name: 'Pendências de aprovação' })
      const acao = lista.getByRole('button', { name: `Detalhes de ${descricao}` })
      await expect(acao).toBeVisible()
      await expect(lista.getByText(outraDescricao, { exact: true })).toHaveCount(0)
      await expect(lista.getByText('Compra de matéria-prima', { exact: true })).toHaveCount(0)
      await semRolagemLateral(page)

      await acao.click()
      const detalhe = page.getByRole('dialog', { name: 'Detalhes da pendência' })
      await expect(detalhe.getByText(contraparte, { exact: true })).toBeVisible()
      await detalhe.getByRole('button', { name: 'Aprovar', exact: true }).click()
      await digitarToken(page, '123456')
      await expect(page.getByText(vazio, { exact: true })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Ver comprovante' })).toBeVisible()
    })

    test(`${id}-b exige um motivo para reprovar e registra a decisão`, async ({ page }) => {
      await entrarDireto(page, rota)
      await page.getByRole('tab', { name: aba, exact: true }).click()
      await page.getByRole('button', { name: `Detalhes de ${descricao}` }).click()
      const detalhe = page.getByRole('dialog', { name: 'Detalhes da pendência' })
      await detalhe.getByRole('button', { name: 'Reprovar', exact: true }).click()
      const dialogo = page.getByRole('dialog', { name: 'Motivo da reprovação' })
      const confirmar = dialogo.getByRole('button', { name: 'Confirmar reprovação' })
      await confirmar.click()
      await expect(dialogo.getByText('Informe o motivo da reprovação.')).toBeVisible()

      const motivo = 'O documento precisa de conferência.'
      await dialogo.getByRole('textbox', { name: 'Motivo', exact: true }).fill(motivo)
      await confirmar.click()
      await expect(page.getByText(vazio, { exact: true })).toBeVisible()

      await page.getByRole('tab', { name: 'Histórico', exact: true }).click()
      const decisao = page.getByRole('row').filter({ hasText: descricao })
      await expect(decisao).toContainText(/reprovad/i)
      await expect(decisao).toContainText(motivo)
    })

    test(`${id}-c mostra o estado vazio na conta sem pendências`, async ({ page }) => {
      await entrarDireto(page, rota, 'atelie-verde')
      await page.getByRole('tab', { name: aba, exact: true }).click()
      await expect(page.getByRole('status').filter({ hasText: vazio })).toBeVisible()
      await expect(page.getByRole('table', { name: 'Pendências de aprovação' })).toHaveCount(0)
      await semRolagemLateral(page)
      // O avatar da moldura tem um defeito registrado no E3 (WCAG 2.5.3).
      expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    })
  })
}
