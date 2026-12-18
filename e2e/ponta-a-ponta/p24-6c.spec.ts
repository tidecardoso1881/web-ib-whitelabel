import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { Locator, Page } from '@playwright/test'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

/** "R$ 250.164,71" -> 25016471 (centavos, para comparar valores sem erro de ponto flutuante). */
function emCentavos(texto: string) {
  const [reais = '', centavos = ''] = texto.replace(/[^\d,]/g, '').split(',')
  return Number(reais) * 100 + Number(centavos)
}

/**
 * Acessibilidade de uma tela do IB. Fica de fora só o achado antigo do avatar da Topbar
 * ("MD" visível x "Menu de ..." no nome acessível), que é da base e não desta tela; o mesmo
 * filtro está nos testes de Cobrança. Qualquer outra violação continua falhando.
 */
async function violacoesDoIb(page: Page) {
  const avatar = await page.getByRole('button', { name: /^Menu de / }).getAttribute('id')
  const violacoes = await violacoesDeAcessibilidade(page)
  return violacoes.filter(
    (falha) =>
      !(falha.startsWith('label-content-name-mismatch:') && falha.endsWith(` -> #${avatar}`)),
  )
}

const CREDITO = 123456 // R$ 1.234,56
const BOLETO = 125035 // R$ 1.250,35 (boleto 000101-2 da Atlas)

test('P24-6c a retaguarda credita e compensa um boleto da Atlas e o IB mostra o saldo e o extrato', async ({
  page,
  request,
  baseURL,
  tema,
}, info) => {
  test.setTimeout(150_000)
  // Cada projeto sobe o servidor real (core, BFF, retaguarda e IB) com uma semente própria,
  // como o P24-5c. Não altera a demonstração de quem roda o teste.
  const porta = Number(new URL(baseURL ?? '').port) + 100 + 20 * info.parallelIndex
  const url = 'http://127.0.0.1:' + porta
  // PW_PRINTS_6C: pasta onde gravar a sequência de capturas (fora do repositório).
  const pasta = process.env.PW_PRINTS_6C
  async function capturar(alvo: Page, etapa: string) {
    if (!pasta) return
    await mkdir(pasta, { recursive: true })
    await alvo.screenshot({
      path: join(pasta, `${info.project.name}-${etapa}.png`),
      fullPage: true,
    })
  }
  const servidor = spawn(
    process.execPath,
    ['scripts/servir-apps.mjs', 'dev', '--port', String(porta), '--host', '127.0.0.1'],
    {
      env: { ...process.env, CORE_DADOS: info.outputPath('core'), VITE_MODO_ADMIN: 'false' },
      stdio: ['ignore', 'ignore', 'inherit'],
      windowsHide: true,
    },
  )
  try {
    await expect
      .poll(
        async () => {
          if (servidor.exitCode !== null) throw new Error('Servidor encerrado')
          return request.get(url + '/api/contas', { headers: { 'X-Sessao': 'usuario-demo' } }).then(
            (r) => r.status(),
            () => 0,
          )
        },
        { timeout: 60000 },
      )
      .toBe(200)

    // Retaguarda: restaura os dados de exemplo e confere que a Atlas voltou ao saldo da semente.
    const painel = await page.context().newPage()
    // O tema do projeto é gravado no navegador antes da primeira página, como faz o `page` do teste.
    await painel.addInitScript((t) => localStorage.setItem('ib-theme', t), tema)
    await painel.goto(url + '/retaguarda')
    await expect(painel.locator('html')).toHaveAttribute('data-theme', tema)
    const botao = (nome: string) => painel.getByRole('button', { name: nome, exact: true })
    await botao('Restaurar dados de exemplo').click()
    await botao('Restaurar dados').click()
    const atlas = painel.getByRole('row').filter({ hasText: 'Atlas' })
    await expect(atlas).toContainText('248.930,15')
    await semRolagemLateral(painel)
    expect(await violacoesDeAcessibilidade(painel)).toEqual([])
    await capturar(painel, '1-retaguarda-antes')

    // IB: lê o saldo da Atlas.
    const saldo: Locator = page.locator('header').getByText(/R\$/).first()
    const lerSaldo = async () => emCentavos(await saldo.innerText())
    await entrarDireto(page, url + '/banco')
    await expect(page.locator('html')).toHaveAttribute('data-theme', tema)
    await expect(saldo).toContainText('248.930,15', { timeout: 30000 })
    const inicial = await lerSaldo()
    await capturar(page, '2-ib-antes')

    // Retaguarda: crédito de R$ 1.234,56 com motivo na Atlas.
    await painel.getByRole('combobox').click()
    await painel.getByRole('option', { name: /Atlas/ }).click()
    await painel.getByLabel('Valor', { exact: true }).fill('1.234,56')
    await painel.getByLabel('Motivo').fill('Crédito de conferência ponta a ponta')
    await botao('Revisar ajuste').click()
    await expect(painel.getByRole('alertdialog')).toContainText('1.234,56')
    await botao('Confirmar ajuste').click()
    await expect(atlas).toContainText('250.164,71')
    await capturar(painel, '3-retaguarda-credito')

    // IB: ao recarregar, o saldo sobe exatamente o valor do crédito e o lançamento está no Extrato.
    await page.reload()
    await expect.poll(lerSaldo).toBe(inicial + CREDITO)
    await page.goto(url + '/banco/extrato')
    const ajuste = page.getByRole('row').filter({ hasText: 'Ajuste a crédito' })
    await expect(ajuste).toContainText('1.234,56')
    await expect.poll(lerSaldo).toBe(inicial + CREDITO)
    expect(await violacoesDoIb(page)).toEqual([])
    await capturar(page, '4-ib-extrato-credito')

    // Retaguarda: compensa o boleto 000101-2 (R$ 1.250,35) da Atlas.
    await painel.getByRole('tab', { name: 'Boletos' }).click()
    const boleto = painel.getByRole('row').filter({ hasText: '000101-2' })
    await expect(boleto).toContainText('1.250,35')
    await semRolagemLateral(painel)
    expect(await violacoesDeAcessibilidade(painel)).toEqual([])
    await capturar(painel, '5-retaguarda-boletos')
    await boleto.getByRole('button', { name: /Compensar/ }).click()
    await expect(painel.getByRole('alertdialog')).toContainText('1.250,35')
    await botao('Confirmar compensação').click()
    await expect(boleto).toHaveCount(0)
    await painel.getByRole('tab', { name: 'Contas' }).click()
    await expect(atlas).toContainText('251.415,06')
    await capturar(painel, '6-retaguarda-compensado')

    // IB: o saldo sobe o valor do boleto e o Extrato mostra o crédito do canal Cobrança.
    await page.reload()
    await expect.poll(lerSaldo).toBe(inicial + CREDITO + BOLETO)
    const compensado = page.getByRole('row').filter({ hasText: 'Boleto compensado' })
    await expect(compensado).toContainText('Cobrança')
    await expect(compensado).toContainText('1.250,35')
    // O crédito anterior continua no Extrato, abaixo do boleto.
    await expect(ajuste).toContainText('1.234,56')
    expect(await violacoesDoIb(page)).toEqual([])
    await capturar(page, '7-ib-extrato-boleto')
    await painel.close()
  } finally {
    servidor.kill()
  }
})
