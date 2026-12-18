import { chromium, expect } from '@playwright/test'
import { join } from 'node:path'
import axe from 'axe-core'
const browser = await chromium.launch()
try {
  for (const colorScheme of ['light', 'dark']) {
    const tema = colorScheme === 'dark' ? 'escuro' : 'claro'
    const page = await browser.newPage({
      colorScheme,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    })
    const erros = []
    page.on('pageerror', (e) => erros.push(e.message))
    const tocar = async (name) =>
      page.getByRole('button', { name, exact: true }).tap({ timeout: 5000 })
    async function conferir(nome, titulo = nome) {
      await expect(
        page.getByRole('heading', {
          name: titulo,
          exact: true,
        }),
      ).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      )
      const falhas = await page.evaluate(async () => {
        const resultado = await window.axe.run({ runOnly: ['color-contrast', 'button-name'] })
        return resultado.violations.map(({ id, nodes }) => [id, nodes.map((n) => n.failureSummary)])
      })
      expect(falhas).toEqual([])
      if (process.env.PRINTS)
        await page.screenshot({
          path: join(process.env.PRINTS, nome.toLowerCase() + '-' + tema + '.png'),
          animations: 'disabled',
        })
    }
    await page.goto('http://127.0.0.1:' + process.env.PW_PORT)
    await page.addScriptTag({ content: axe.source })
    let consultas = 0
    page.on('request', (r) => {
      if (r.url().endsWith('/api/contas')) consultas++
    })
    await conferir('Entrar', 'Olá, Marina')
    for (const nome of ['Token', 'QR Code', 'Fale conosco']) {
      await tocar(nome)
      await conferir(nome)
      await tocar(nome === 'Fale conosco' ? 'Fechar' : 'Voltar')
    }
    await tocar('Primeiro acesso')
    await conferir('Confirme sua identidade')
    const cpf = page.getByLabel('CPF', { exact: true })
    await cpf.fill('12345678909')
    await expect(cpf).toHaveValue('123.456.789-09')
    await tocar('Continuar')
    await conferir('Crie sua senha de acesso')
    const nova = page.getByLabel('Nova senha', { exact: true })
    const repetir = page.getByLabel('Repita a senha', { exact: true })
    await nova.fill('12345678')
    await tocar('Confirmar')
    await expect(page.getByRole('alert')).toContainText('oito números')
    await nova.fill('83725160')
    await tocar('Confirmar')
    await expect(page.getByRole('alert')).toContainText('não coincidem')
    await repetir.fill('83725160')
    await tocar('Confirmar')
    await conferir('Simulação concluída')
    await tocar('Ir para o login')
    await tocar('Voltar')
    await tocar('Entrar com outro usuário')
    await cpf.fill('12345678900')
    await tocar('Continuar')
    await expect(page.getByRole('alert')).toContainText('CPF inválido')
    await conferir('Entrar com outro usuário')
    await cpf.fill('12345678909')
    await tocar('Continuar')
    await conferir('Senha de acesso')
    await tocar('Esqueci a senha')
    await conferir('Esqueci a senha', 'Confirme sua identidade')
    await cpf.fill('12345678909')
    await tocar('Continuar')
    await nova.fill('83725160')
    await repetir.fill('83725160')
    await tocar('Confirmar')
    await expect(page.getByText(/use a senha da demonstração, 48270536/)).toBeVisible()
    await tocar('Ir para o login')
    async function digitar(senha) {
      for (const n of senha)
        await page.getByRole('button', { name: new RegExp('^' + n + ' ou | ou ' + n + '$') }).tap()
    }
    await digitar('00000000')
    await tocar('Entrar')
    await expect(page.getByRole('alert')).toContainText('Senha incorreta')
    await conferir('Senha incorreta', 'Senha de acesso')
    expect(consultas).toBe(0)
    await tocar('Voltar')
    await tocar('Entrar')
    await digitar('0')
    await tocar('Apagar')
    await digitar('48270536')
    await conferir('Senha preenchida', 'Senha de acesso')
    const resposta = page.waitForResponse((r) => r.url().endsWith('/api/contas'), { timeout: 6000 })
    await tocar('Entrar')
    const [conta] = (await (await resposta).json()).itens
    await expect(
      page
        .getByText(conta.saldo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), {
          exact: true,
        })
        .first(),
    ).toBeVisible()
    await expect(page.getByText('Carregando…')).toHaveCount(0)
    await conferir('Início')
    const extrato = page.waitForResponse((r) => r.url().includes('tamanho=100'), { timeout: 6000 })
    await tocar('Ver extrato')
    const { itens } = await (await extrato).json()
    for (const item of itens)
      await expect(
        page.getByText(item.contraparte, { exact: true }).filter({ visible: true }).first(),
      ).toBeVisible()
    await conferir('Extrato')
    await tocar('Voltar ao início')
    await tocar('Sair')
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
    expect(erros).toEqual([])
    console.log(tema, conta.saldo, itens.length)
    await page.close()
  }
} finally {
  await browser.close()
}
