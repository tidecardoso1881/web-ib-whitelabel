import { readFile } from 'node:fs/promises'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

// O nome acessível do avatar é uma ocorrência existente, coberta pela regressão do portal.
const avatarDoPortal = ['label-content-name-mismatch']

test.describe('H5.5 Comprovante do extrato', () => {
  test('H5.5-a abre o comprovante com os dados da TED e preserva os filtros ao voltar', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/extrato?tipo=saidas&canal=TED')
    await page
      .getByRole('link', { name: /ver comprovante de fornecedor alfa ltda/i })
      .first()
      .click()

    await expect(page).toHaveURL(/\/banco\/extrato\/comprovante\/m1\?tipo=saidas&canal=TED$/)
    await expect(page.getByRole('heading', { name: 'Comprovante' })).toBeVisible()
    const detalhes = page.getByRole('article')
    await expect(detalhes.getByText('TED enviada', { exact: true })).toBeVisible()
    await expect(detalhes.getByText('Fornecedor Alfa Ltda.', { exact: true })).toBeVisible()
    await expect(detalhes.getByText('Concluída', { exact: true })).toBeVisible()
    await expect(detalhes.getByText('R$ 5.200,00')).toBeVisible()
    await expect(detalhes.getByText('Código de autenticação', { exact: true })).toBeVisible()
    await expect(detalhes.getByText(/^E[0-9A-F]{8}$/)).toBeVisible()
    await semRolagemLateral(page)
    expect(await violacoesDeAcessibilidade(page, avatarDoPortal)).toEqual([])

    await page
      .getByRole('navigation', { name: 'Você está em' })
      .getByRole('link', { name: 'Extrato' })
      .click()
    await expect(page).toHaveURL(/\/banco\/extrato\?tipo=saidas&canal=TED$/)
  })

  test('H5.5-b baixa um PDF e copia um resumo sem dados da conta nem valores ocultos', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await entrarDireto(page, '/banco/extrato/comprovante/m1')

    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Baixar PDF' }).click()
    const pdf = await download
    expect(pdf.suggestedFilename()).toBe('comprovante-m1.pdf')
    expect((await readFile(await pdf.path())).subarray(0, 5).toString('ascii')).toBe('%PDF-')

    const compartilhar = page.getByRole('button', { name: 'Compartilhar' })
    await compartilhar.click()
    await expect(page.getByText('Copiado', { exact: true }).first()).toBeVisible()
    const resumo = await page.evaluate(() => navigator.clipboard.readText())
    expect(resumo).toContain('Comprovante de demonstração · TED')
    expect(resumo).toMatch(/Valor enviado: R\$\s5\.200,00/)
    expect(resumo).not.toMatch(/Fornecedor Alfa|atlas|CNPJ|Agência|Autenticação/i)

    await page.getByRole('button', { name: 'Ocultar valores' }).click()
    await compartilhar.click()
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toMatch(/^Comprovante.*\r?\nData: .*\r?\nSituação: Concluída$/)
  })

  test('H5.5-c abre o agendamento sem comprovante e leva à tela de cancelamento', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/extrato?tipo=futuros')
    await page.getByRole('link', { name: /ver agendamento de clínica vida plena/i }).click()

    await expect(page.getByRole('heading', { name: 'Detalhe do agendamento' })).toBeVisible()
    const detalhes = page.getByRole('article')
    await expect(detalhes.getByText('Clínica Vida Plena', { exact: true })).toBeVisible()
    await expect(detalhes.getByText('Agendado', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Baixar PDF' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Compartilhar' })).toHaveCount(0)
    await expect(detalhes.getByText('Código de autenticação')).toHaveCount(0)
    await semRolagemLateral(page)
    expect(await violacoesDeAcessibilidade(page, avatarDoPortal)).toEqual([])

    const urlDetalhe = page.url()
    await detalhes.getByRole('link', { name: 'Pix agendado', exact: true }).click()
    await expect(page).toHaveURL(/\/banco\/pix\/agendado$/)
    await expect(page.getByRole('heading', { name: 'Pix agendado' })).toBeVisible()
    await page.getByRole('button', { name: /Ver detalhes do Pix para Clínica Vida Plena/i }).click()
    await expect(page.getByRole('button', { name: 'Cancelar este envio' })).toBeVisible()

    await page.evaluate(() => localStorage.setItem('ib:recursos-perfil', 'comercial'))
    await page.goto(urlDetalhe)
    await detalhes.getByRole('link', { name: 'Pix agendado (bloqueado na demonstração)' }).click()
    await expect(page).toHaveURL(/\/banco\/pix\/agendado$/)
    await expect(page.getByRole('heading', { name: 'Disponível na versão completa' })).toBeVisible()
  })
})
