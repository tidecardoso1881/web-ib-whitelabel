import type { Page } from '@playwright/test'
import { entrarDireto, expect, test, violacoesDeAcessibilidade } from '../support/fixtures'

// P00b Recursos liberados e bloqueados (cartão P00b). O build do e2e liga o modo administrador
// (VITE_MODO_ADMIN, em playwright.config.ts); o perfil comercial vem do localStorage.
const menu = (page: Page) => page.getByRole('navigation', { name: 'Menu principal' })
const bloqueadosNoMenu = (page: Page) =>
  menu(page).getByRole('button', { name: /\(bloqueado na demonstração\)/ })

async function usarPerfil(page: Page, perfil: 'completo' | 'comercial') {
  await page.addInitScript((p) => {
    // Só na primeira página da aba, para um recarregamento não desfazer o que o teste mudou.
    if (sessionStorage.getItem('e2e:perfil')) return
    sessionStorage.setItem('e2e:perfil', '1')
    localStorage.setItem('ib:recursos-perfil', p)
  }, perfil)
}

test.describe('P00b Recursos bloqueáveis', () => {
  test('P00b-a perfil completo (padrão): nenhum cadeado e as telas abrem', async ({ page }) => {
    await entrarDireto(page, '/banco')
    await expect(menu(page).getByRole('button', { name: /Aprovações/ })).toBeVisible()
    await expect(bloqueadosNoMenu(page)).toHaveCount(0)
    await menu(page).getByRole('button', { name: 'Aprovações' }).click()
    await expect(page).toHaveURL(/\/banco\/aprovacoes$/)
    await expect(page.getByText('Disponível na versão completa')).toHaveCount(0)
  })

  test('P00b-b perfil comercial: todos os itens aparecem e só os bloqueados têm cadeado', async ({
    page,
  }) => {
    await usarPerfil(page, 'comercial')
    await entrarDireto(page, '/banco')
    await expect(bloqueadosNoMenu(page)).toHaveCount(6)
    for (const nome of ['Aprovações', 'Cartões', 'Crédito', 'Limites', 'Tarifas', 'Multicontas']) {
      await expect(
        menu(page).getByRole('button', { name: `${nome} (bloqueado na demonstração)` }),
      ).toBeVisible()
    }
    for (const nome of ['Início', 'Pix', 'Extrato', 'Cobrança', 'Ajuda']) {
      await expect(menu(page).getByRole('button', { name: nome, exact: true })).toBeVisible()
    }
  })

  test('P00b-c recurso bloqueado: trilha e título nítidos, página inerte e cartão de aviso', async ({
    page,
  }) => {
    await usarPerfil(page, 'comercial')
    await entrarDireto(page, '/banco')
    await bloqueadosNoMenu(page).first().click()
    await expect(page).toHaveURL(/\/banco\/aprovacoes$/)
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toContainText('Aprovações')
    await expect(page.getByRole('heading', { level: 1, name: 'Aprovações' })).toBeVisible()
    const cartao = page.getByRole('region', { name: 'Disponível na versão completa' })
    await expect(cartao).toBeVisible()
    await expect(
      cartao.getByRole('heading', { name: 'Disponível na versão completa' }),
    ).toBeFocused()
    await expect(page.locator('[data-recurso-bloqueado]')).toHaveAttribute('inert', '')
  })

  test('P00b-d "Quero o meu banco" abre o contato e "Voltar ao início" leva à Início', async ({
    page,
  }) => {
    await usarPerfil(page, 'comercial')
    await entrarDireto(page, '/banco/aprovacoes')
    const cartao = page.getByRole('region', { name: 'Disponível na versão completa' })
    await cartao.getByRole('button', { name: 'Quero o meu banco' }).click()
    await expect(page.getByRole('dialog', { name: 'Quero o meu banco' })).toBeVisible()
    await page.keyboard.press('Escape')
    await cartao.getByRole('button', { name: 'Voltar ao início' }).click()
    await expect(page).toHaveURL(/\/banco$/)
  })

  test('P00b-e abrir o endereço direto também mostra a tela bloqueada, inclusive nas rotas filhas', async ({
    page,
  }) => {
    await usarPerfil(page, 'comercial')
    await entrarDireto(page, '/banco/aprovacoes/qualquer-coisa')
    await expect(page.getByRole('heading', { name: 'Disponível na versão completa' })).toBeVisible()
    await page.goto('/banco/pix/agendado')
    await expect(page.getByRole('heading', { name: 'Disponível na versão completa' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: 'Pix agendado' })).toBeVisible()
  })

  test('P00b-f atalhos de recurso bloqueado aparecem com cadeado, também em Organizar atalhos', async ({
    page,
  }) => {
    await usarPerfil(page, 'comercial')
    await entrarDireto(page, '/banco/pix')
    const atalhos = page.getByRole('list', { name: /Atalhos/ })
    await expect(
      atalhos.getByRole('button', { name: /Limites da conta.*bloqueado na demonstração/ }),
    ).toBeVisible()
    await expect(atalhos.getByRole('button', { name: /Minhas chaves/ })).not.toContainText(
      'bloqueado',
    )
    await atalhos.getByRole('button', { name: 'Organizar atalhos' }).click()
    const painel = page.getByRole('dialog', { name: 'Organizar atalhos' })
    await expect(
      painel.getByRole('checkbox', { name: /Limites da conta.*bloqueado na demonstração/ }),
    ).toBeVisible()
    await expect(painel.getByRole('checkbox', { name: /Minhas chaves.*bloqueado/ })).toHaveCount(0)
    // O atalho bloqueado pode ser organizado normalmente.
    await expect(painel.getByRole('checkbox', { name: /Limites da conta/ })).toBeEnabled()
  })

  test('P00b-g a tela bloqueada não tem violações de acessibilidade', async ({ page }) => {
    await usarPerfil(page, 'comercial')
    await entrarDireto(page, '/banco/aprovacoes')
    await expect(page.getByRole('heading', { name: 'Disponível na versão completa' })).toBeVisible()
    // label-content-name-mismatch: botão do avatar ("MD" x "Menu de ..."), achado antigo da base.
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('P00b-h modo administrador: o menu do avatar tem o item e a página abre', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco')
    await page.getByRole('button', { name: /^Menu de / }).click()
    await page.getByRole('menuitem', { name: 'Recursos da demonstração' }).click()
    await expect(page).toHaveURL(/\/banco\/admin\/recursos$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Recursos da demonstração' }),
    ).toBeVisible()
  })

  test('P00b-i bloquear Aprovações vale na hora, continua ao recarregar e Restaurar padrão libera tudo', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco/admin/recursos')
    await page.getByRole('switch', { name: 'Aprovações' }).click()
    await expect(
      menu(page).getByRole('button', { name: 'Aprovações (bloqueado na demonstração)' }),
    ).toBeVisible()
    await page.reload()
    await expect(page.getByRole('switch', { name: 'Aprovações' })).not.toBeChecked()
    await expect(bloqueadosNoMenu(page)).toHaveCount(1)
    await page.getByRole('button', { name: 'Restaurar padrão' }).click()
    await expect(bloqueadosNoMenu(page)).toHaveCount(0)
    await expect(page.getByRole('switch', { name: 'Aprovações' })).toBeChecked()
  })

  test('P00b-j aplicar o perfil comercial muda os interruptores e o menu', async ({ page }) => {
    await entrarDireto(page, '/banco/admin/recursos')
    await page.getByRole('button', { name: 'Aplicar perfil comercial' }).click()
    await expect(bloqueadosNoMenu(page)).toHaveCount(6)
    await expect(page.getByRole('switch', { name: 'Cartões' })).not.toBeChecked()
    await expect(page.getByRole('switch', { name: 'Extrato', exact: true })).toBeChecked()
    await page.getByRole('button', { name: 'Aplicar perfil completo' }).click()
    await expect(bloqueadosNoMenu(page)).toHaveCount(0)
  })
})
