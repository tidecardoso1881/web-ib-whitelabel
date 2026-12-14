import type { Page } from '@playwright/test'
import { ROTEIROS } from '../../src/features/tours/roteiros'
import {
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

// P16 Tours guiados de demonstração. O botão "Demonstração" fica no cabeçalho, ao lado do sino;
// cada tour é um recurso (tours.pix, tours.cobranca, tours.extrato) que o administrador pode bloquear.
const botao = (page: Page) => page.getByRole('button', { name: 'Demonstração' })
const popover = (page: Page) => page.locator('.driver-popover')
const avancar = (page: Page) => popover(page).getByRole('button', { name: /^(Avançar|Concluir)$/ })

async function abrirLista(page: Page) {
  await entrarDireto(page, '/banco')
  await botao(page).click()
  return page.getByRole('dialog', { name: 'Demonstrações guiadas' })
}

async function iniciar(page: Page, titulo: string) {
  const lista = await abrirLista(page)
  await lista.getByRole('button', { name: new RegExp(`^${titulo}`) }).click()
}

const tourDe = (id: string) => ROTEIROS.find((roteiro) => roteiro.id === id)!

test.describe('P16 Tours guiados', () => {
  test('P16-a o botão Demonstração lista os 3 tours e o tour começa no passo 1, na tela certa', async ({
    page,
  }) => {
    const lista = await abrirLista(page)
    for (const nome of ['Pix', 'Cobrança', 'Extrato']) {
      await expect(lista.getByRole('button', { name: new RegExp(`^${nome}`) })).toBeVisible()
    }
    await lista.getByRole('button', { name: /^Pix/ }).click()
    const pix = tourDe('pix')
    await expect(popover(page)).toBeVisible()
    await expect(popover(page).getByText(`1 de ${pix.passos.length}`)).toBeVisible()
    await expect(popover(page).getByText(pix.passos[0].titulo, { exact: true })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`${pix.passos[0].rota}$`))
    await expect(page.getByRole('dialog', { name: 'Demonstrações guiadas' })).toHaveCount(0)
  })

  test('P16-b avançar e voltar funcionam e cada passo destaca o elemento certo', async ({
    page,
  }) => {
    await iniciar(page, 'Pix')
    const { passos } = tourDe('pix')
    await expect(popover(page).getByText(`1 de ${passos.length}`)).toBeVisible()
    await avancar(page).click()
    await expect(popover(page).getByText(`2 de ${passos.length}`)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`${passos[1].rota}$`))
    await popover(page).getByRole('button', { name: 'Voltar' }).click()
    await expect(popover(page).getByText(`1 de ${passos.length}`)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`${passos[0].rota}$`))
    await semRolagemLateral(page)
  })

  for (const roteiro of ['pix', 'cobranca', 'extrato'] as const) {
    test(`P16-b o tour ${roteiro} percorre todos os passos, destaca o elemento de cada um e conclui`, async ({
      page,
    }) => {
      const { passos, titulo } = tourDe(roteiro)
      await iniciar(page, titulo)
      for (const [indice, passo] of passos.entries()) {
        await expect(popover(page).getByText(`${indice + 1} de ${passos.length}`)).toBeVisible()
        await expect(popover(page).getByText(passo.titulo, { exact: true })).toBeVisible()
        await expect(page).toHaveURL(new RegExp(`${passo.rota}$`))
        if (passo.alvo) {
          const alvo = page.locator(`[data-tour="${passo.alvo}"]`)
          await expect(alvo).toHaveCount(1)
          await expect(page.locator('.driver-active-element')).toHaveAttribute(
            'data-tour',
            passo.alvo,
          )
          await expect(alvo).toBeInViewport()
        }
        await avancar(page).click()
      }
      await expect(popover(page)).toHaveCount(0)
    })
  }

  test('P16-c com o recurso do tour bloqueado no administrador, ele some da lista', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('ib:recursos-config', '{"versao":1,"bloqueados":["tours.cobranca"]}'),
    )
    const lista = await abrirLista(page)
    await expect(lista.getByRole('button', { name: /^Pix/ })).toBeVisible()
    await expect(lista.getByRole('button', { name: /^Extrato/ })).toBeVisible()
    await expect(lista.getByRole('button', { name: /^Cobrança/ })).toHaveCount(0)
  })

  test('P16-c com todos os tours bloqueados, o botão Demonstração some', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('ib:recursos-config', '{"versao":1,"bloqueados":["tours"]}'),
    )
    await entrarDireto(page, '/banco')
    await expect(page.getByRole('button', { name: 'Notificações' }).first()).toBeVisible()
    await expect(botao(page)).toHaveCount(0)
  })

  test('P16-d teclado: Tab chega ao botão, Esc fecha o tour e o foco volta ao botão', async ({
    page,
  }) => {
    await entrarDireto(page, '/banco')
    await botao(page).focus()
    await expect(botao(page)).toBeFocused()
    await page.keyboard.press('Enter')
    const lista = page.getByRole('dialog', { name: 'Demonstrações guiadas' })
    await expect(lista).toBeVisible()
    await lista.getByRole('button', { name: /^Pix/ }).focus()
    await page.keyboard.press('Enter')
    await expect(popover(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(popover(page)).toHaveCount(0)
    await expect(botao(page)).toBeFocused()
  })

  test('P16 o botão Fechar sai do tour a qualquer momento', async ({ page }) => {
    await iniciar(page, 'Extrato')
    await avancar(page).click()
    await popover(page).getByRole('button', { name: 'Fechar' }).click()
    await expect(popover(page)).toHaveCount(0)
    await expect(botao(page)).toBeFocused()
  })

  test('P16 a lista e o passo do tour não têm violações de acessibilidade nem rolagem lateral', async ({
    page,
  }) => {
    const lista = await abrirLista(page)
    await expect(lista).toBeVisible()
    // O avatar da moldura tem um defeito registrado no E3 (WCAG 2.5.3).
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
    await lista.getByRole('button', { name: /^Pix/ }).click()
    await expect(popover(page)).toBeVisible()
    // O balão entra com fade: o contraste só vale depois que a animação termina.
    await expect(popover(page)).toHaveCSS('opacity', '1')
    await semRolagemLateral(page)
    expect(await violacoesDeAcessibilidade(page, ['label-content-name-mismatch'])).toEqual([])
  })

  test('P16b fechar o tour com Esc durante a troca de tela não o reabre', async ({ page }) => {
    await iniciar(page, 'Pix')
    const { passos } = tourDe('pix')
    // Avança até o último passo antes de uma troca de rota e aperta Esc logo depois do "Avançar".
    const proximaTroca = passos.findIndex((passo, i) => i > 0 && passo.rota !== passos[i - 1].rota)
    expect(proximaTroca).toBeGreaterThan(0)
    for (let i = 0; i < proximaTroca - 1; i++) await avancar(page).click()
    await expect(popover(page).getByText(`${proximaTroca} de ${passos.length}`)).toBeVisible()
    await avancar(page).click()
    await page.keyboard.press('Escape')
    await expect(popover(page)).toHaveCount(0)
    await page.waitForTimeout(7_000)
    await expect(popover(page)).toHaveCount(0)
    await expect(page.locator('.driver-overlay')).toHaveCount(0)
  })

  test('P16b o balão usa os tokens do tema: espaço interno, raio e tamanho do texto vêm das variáveis', async ({
    page,
  }) => {
    await iniciar(page, 'Pix')
    const estilo = await popover(page).evaluate((el) => {
      const css = getComputedStyle(el)
      const titulo = getComputedStyle(el.querySelector('.driver-popover-title') as Element)
      return {
        padding: css.paddingLeft,
        raio: css.borderTopLeftRadius,
        sombra: css.boxShadow,
        tituloTamanho: titulo.fontSize,
      }
    })
    // --spacing x 5, --radius-lg e --text-subtitle do tema.
    expect(estilo.padding).toBe('20px')
    expect(estilo.raio).toBe('10px')
    expect(estilo.sombra).not.toBe('none')
    expect(estilo.tituloTamanho).toBe('18px')
  })

  test('P16b os botões do balão usam as cores de ação do tema', async ({ page }) => {
    await iniciar(page, 'Pix')
    const cores = await popover(page).evaluate((el) => {
      const proximo = el.querySelector('.driver-popover-next-btn') as HTMLElement
      const ref = document.createElement('span')
      ref.style.background = 'var(--ib-brand-action)'
      ref.style.color = 'var(--ib-content-on-action)'
      el.append(ref)
      const esperado = getComputedStyle(ref)
      const atual = getComputedStyle(proximo)
      const r = {
        fundo: atual.backgroundColor,
        fundoTema: esperado.backgroundColor,
        texto: atual.color,
        textoTema: esperado.color,
      }
      ref.remove()
      return r
    })
    expect(cores.fundo).toBe(cores.fundoTema)
    expect(cores.texto).toBe(cores.textoTema)
  })
})
