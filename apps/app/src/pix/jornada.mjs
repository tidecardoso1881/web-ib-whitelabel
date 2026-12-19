import { chromium, expect } from '@playwright/test'
import axe from 'axe-core'
import { join } from 'node:path'
const browser = await chromium.launch()
try {
  for (const colorScheme of ['light', 'dark']) {
    const p = await browser.newPage({
      colorScheme,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    })
    p.setDefaultTimeout(5000)
    const erros = []
    p.on('pageerror', (e) => erros.push(e.message))
    const botao = (name) =>
      p.getByRole('button', { name, exact: true }).filter({ visible: true }).last()
    const tocar = (name) => botao(name).tap()
    const campo = (name) => p.getByLabel(name, { exact: true }).last()
    async function verificar(n, rotulo) {
      await expect(p.getByText(rotulo, { exact: true }).last()).toBeVisible()
      await p.setViewportSize({ width: 390, height: 3000 })
      const altura = await p
        .getByText(rotulo, { exact: true })
        .last()
        .evaluate((el) => {
          let atual = el
          while (
            atual &&
            getComputedStyle(atual).overflowY !== 'auto' &&
            getComputedStyle(atual).overflowY !== 'scroll'
          )
            atual = atual.parentElement
          return Math.max(844, Math.ceil(atual.firstElementChild.getBoundingClientRect().height))
        })
      await p.setViewportSize({ width: 390, height: altura })
      const falhas = await p.evaluate(async () =>
        (await window.axe.run({ runOnly: ['color-contrast', 'button-name'] })).violations.map(
          (v) => [v.id, v.nodes.map((item) => item.failureSummary)],
        ),
      )
      expect(falhas).toEqual([])
      // O cabeçalho da conta tem fundo claro no tema Claro e segue escuro no Escuro.
      const luminancia = await p
        .getByText('Saldo disponível', { exact: true })
        .first()
        .evaluate((el) => {
          let atual = el
          let cor = getComputedStyle(atual).backgroundColor
          while (atual.parentElement && /, 0\)$|^transparent$/.test(cor)) {
            atual = atual.parentElement
            cor = getComputedStyle(atual).backgroundColor
          }
          const [r, g, b] = cor
            .match(/[\d.]+/g)
            .slice(0, 3)
            .map((v) => {
              const c = Number(v) / 255
              return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
            })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        })
      if (colorScheme === 'light') expect(luminancia).toBeGreaterThan(0.8)
      else expect(luminancia).toBeLessThan(0.2)
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
      if (process.env.PRINTS)
        await p.screenshot({
          path: join(process.env.PRINTS, n + '-' + colorScheme + '.png'),
          animations: 'disabled',
        })
      await p.setViewportSize({ width: 390, height: 844 })
    }
    const senha = campo('Senha eletrônica (6 dígitos)')
    const token = campo('Token (6 dígitos)')
    let envios = 0
    p.on('request', (r) => {
      if (r.method() === 'POST' && r.url().endsWith('/transferencias')) envios++
    })
    async function confirmar(pix = false) {
      await tocar('Continuar')
      // Na web não há biometria: o toque em Confirmar abre senha e token.
      await tocar('Confirmar')
      await senha.fill('246810')
      await token.fill('135790')
      await tocar('Confirmar')
      if (pix) {
        await expect(p.getByRole('heading', { name: 'Comprovante de transferência' })).toBeVisible()
        await expect(botao('Compartilhar')).toBeVisible()
      }
      await expect(botao('Voltar ao Pix')).toBeVisible()
      await tocar('Voltar ao Pix')
    }
    await p.goto('http://127.0.0.1:' + process.env.PW_PORT + '/pix')
    await p.addScriptTag({ content: axe.source })
    await tocar('Entrar')
    // Em celular de 375 pt o atalho "Pix automático" aparece inteiro, sem corte na borda da faixa.
    await p.setViewportSize({ width: 375, height: 844 })
    const automatico = p
      .getByRole('button', { name: /^Pix\s+automático$/ })
      .filter({ visible: true })
    await expect(automatico).toBeInViewport({ ratio: 0.99 })
    await expect(p.getByText('Pix automático', { exact: true }).first()).toBeInViewport({
      ratio: 0.99,
    })
    await p.setViewportSize({ width: 390, height: 844 })
    await verificar(1, 'Fluxo de caixa Pix')
    // Gráfico de linhas: datas no eixo, "Entrada total" e "Saída total" e o resumo em texto.
    await expect(p.getByText(/^\d{2}\/\d{2}$/)).toHaveCount(7)
    await expect(p.getByText('Entrada total', { exact: true })).toBeVisible()
    await expect(p.getByText('Saída total', { exact: true })).toBeVisible()
    for (const dias of [15, 30, 60, 7]) {
      const b = p.getByRole('button', { name: 'Últimos ' + dias + ' dias' }).first()
      await b.tap()
      await expect(b).toHaveText('Últimos ' + dias + ' dias')
      const grafico = p.getByRole('img', {
        name: new RegExp('^Fluxo de caixa Pix\\. Últimos ' + dias + ' dias'),
      })
      await expect(grafico).toBeVisible()
      await expect(grafico).toHaveAccessibleName(/Entradas totais R\$.+Saídas totais R\$/)
      await expect(p.getByText('Entrada total', { exact: true })).toBeVisible()
      await expect(p.getByText('Saída total', { exact: true })).toBeVisible()
    }
    await tocar('Ocultar valores')
    await expect(p.getByText(/R\$\s*[\d]/)).toHaveCount(0)
    await expect(p.getByRole('img', { name: /^Fluxo de caixa Pix/ })).toHaveCount(0)
    await tocar('Enviar')
    await verificar(2, 'Contatos recorrentes')
    await campo('Buscar favorecido').fill('Marina')
    await expect(botao('Marina Duarte, Pix')).toBeVisible()
    await campo('Buscar favorecido').fill('')
    await tocar('Pix')
    await verificar(3, 'Chave Pix')
    await campo('Chave Pix').fill('inválida')
    await expect(botao('Continuar')).toBeDisabled()
    await tocar('Ler QR Code')
    await expect(campo('Código QR Code')).toBeVisible()
    await tocar('Mostrar valores')
    await verificar(4, 'Valor a pagar')
    await tocar('No vencimento')
    await confirmar(true)
    await expect(p.getByText('1 Pix agendado')).toBeVisible()
    await tocar('Enviar')
    await tocar('Pix')
    await campo('Chave Pix').fill('teste@example.com')
    await campo('Nome ou razão social (opcional)').fill('Estúdio Lua')
    await campo('Salvar como favorecido').click()
    await tocar('Continuar')
    await campo('Valor').fill('12,34')
    await confirmar(true)
    await tocar('Enviar')
    await expect(botao('Estúdio Lua, Pix')).toBeVisible()
    await tocar('TED')
    await campo('Nome do favorecido').fill('Ateliê Verde')
    await campo('Agência').fill('0001')
    await campo('Conta').fill('34567-8')
    await campo('Valor').fill('15')
    await confirmar()
    await tocar('Enviar')
    await tocar('TEF')
    await p.getByRole('button', { name: /Nova Rota Logística/ }).tap()
    await campo('Valor').fill('0,01')
    await tocar('Continuar')
    await tocar('Confirmar')
    await expect(senha).toBeVisible()
    await expect(botao('Confirmar')).toBeDisabled()
    await senha.fill('24681')
    await token.fill('135790')
    await expect(botao('Confirmar')).toBeDisabled()
    await senha.fill('246810')
    await token.fill('13579')
    await expect(botao('Confirmar')).toBeDisabled()
    await senha.fill('111111')
    await token.fill('135790')
    await expect(botao('Confirmar')).toBeEnabled()
    await tocar('Confirmar')
    await expect(p.getByText('Senha ou token incorretos.')).toBeVisible()
    await verificar(5, 'Senha eletrônica (6 dígitos)')
    await senha.fill('246810')
    await token.fill('111111')
    await tocar('Confirmar')
    await expect(p.getByText('Senha ou token incorretos.')).toBeVisible()
    expect(envios).toBe(0)
    await expect(botao('Voltar ao Pix')).toHaveCount(0)
    await tocar('Cancelar')
    const resposta = p.waitForResponse((r) => r.url().endsWith('/transferencias'))
    await confirmar()
    expect((await resposta).ok()).toBe(true)
    expect(envios).toBe(1)
    expect(erros).toEqual([])
    console.log(colorScheme, 'Pix por chave e QR Code')
    await p.close()
  }
} finally {
  await browser.close()
}
