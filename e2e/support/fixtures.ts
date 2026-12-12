import { createRequire } from 'node:module'
import { test as base, expect, type Page } from '@playwright/test'

export type Tema = 'dark' | 'light'
export type Dispositivo = 'computador' | 'tablet'

/** Opções de cada projeto do playwright.config.ts. */
export interface Opcoes {
  tema: Tema
  dispositivo: Dispositivo
}

/**
 * `test` do projeto: igual ao do Playwright, mais o tema e o dispositivo do projeto.
 * O tema é gravado no navegador antes da primeira página abrir, só uma vez por aba,
 * para que um teste que troque o tema e recarregue veja a troca guardada.
 */
export const test = base.extend<Opcoes>({
  tema: ['dark', { option: true }],
  dispositivo: ['computador', { option: true }],
  colorScheme: async ({ tema }, usar) => usar(tema),
  page: async ({ page, tema }, usar) => {
    await page.addInitScript((t) => {
      if (sessionStorage.getItem('e2e:tema')) return
      localStorage.setItem('ib-theme', t)
      sessionStorage.setItem('e2e:tema', '1')
    }, tema)
    await usar(page)
  },
})

export { expect }

/** Conta fictícia de src/demo/usuarios.ts. */
export type ContaDemo = 'atlas' | 'nova-rota' | 'atelie-verde'

export const CPF_DEMO = '123.456.789-09'

/**
 * Login pela tela, como o usuário faz: CPF, senha de 6 toques no teclado virtual,
 * token e escolha da conta. Use quando o teste é sobre o login.
 */
export async function entrarPelaTela(page: Page, conta: ContaDemo = 'atlas', token = '123456') {
  await page.goto('/entrar')
  await page.getByLabel('CPF').fill(CPF_DEMO)
  await page.getByRole('button', { name: 'Entrar' }).click()
  const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await senha.getByRole('button', { name: 'Confirmar' }).click()
  await digitarToken(page, token)
  await expect(page.getByRole('heading', { name: 'Escolha a conta' })).toBeVisible()
  await page.getByRole('button', { name: nomeDaConta[conta] }).click()
  await expect(page).toHaveURL(/\/banco$/)
}

export async function digitarToken(page: Page, codigo: string) {
  const token = page.getByRole('dialog', { name: 'Autenticação' })
  await token.getByRole('textbox', { name: 'Número 1 de 6' }).click()
  await page.keyboard.type(codigo)
  await token.getByRole('button', { name: 'Autenticar' }).click()
  return token
}

const nomeDaConta: Record<ContaDemo, RegExp> = {
  atlas: /Atlas Comércio/,
  'nova-rota': /Nova Rota/,
  'atelie-verde': /Ateliê Verde/,
}

/**
 * Atalho para testes que não são sobre o login: grava a sessão de demonstração
 * (a mesma que o login grava) e abre direto o endereço pedido do banco.
 */
export async function entrarDireto(page: Page, caminho = '/banco', conta: ContaDemo = 'atlas') {
  await page.addInitScript((accountId) => {
    // Só na primeira página da aba: depois de "Sair", a sessão não pode voltar sozinha.
    if (sessionStorage.getItem('e2e:sessao')) return
    sessionStorage.setItem('e2e:sessao', '1')
    sessionStorage.setItem(
      'ib:session',
      JSON.stringify({ userId: 'usuario-demo', accountId, startedAt: Date.now() }),
    )
  }, conta)
  await page.goto(caminho)
}

/** Página sem rolagem para o lado (critério comum de tablet). */
export async function semRolagemLateral(page: Page) {
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(sobra, 'a página rola para o lado').toBeLessThanOrEqual(0)
}

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

/**
 * Acessibilidade (WCAG 2.1 AA) com o axe na página como está agora, no tema do projeto.
 * Devolve as regras violadas e onde, para a mensagem de falha ser legível. `ignorar` serve só
 * para um problema já reportado e ainda aberto; diga no teste qual é e onde foi reportado.
 */
export async function violacoesDeAcessibilidade(page: Page, ignorar: string[] = []) {
  await page.addScriptTag({ path: axePath })
  const todas = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (...a: unknown[]) => Promise<AxeResult> } }).axe
    const r = await axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    })
    return r.violations.map((v) => ({
      id: v.id,
      texto: `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
    }))
  })
  return todas.filter((v) => !ignorar.includes(v.id)).map((v) => v.texto)
}

interface AxeResult {
  violations: { id: string; help: string; nodes: { target: string[] }[] }[]
}
