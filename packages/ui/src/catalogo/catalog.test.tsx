// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { axeViolations, renderWithBrand } from '@ib/ui/test/render'
import { CatalogPage } from './CatalogPage'
import { catalogEntries, collectEntries } from './registry'
import type { CatalogEntry } from './types'

const entry = (id: string, group: CatalogEntry['group'], order?: number): CatalogEntry => ({
  id,
  name: id,
  group,
  order,
  description: 'x',
  render: () => null,
})

describe('registro do catálogo', () => {
  it('encontra sozinho os arquivos *.catalog.tsx', () => {
    expect(catalogEntries.map((e) => e.id)).toEqual(
      expect.arrayContaining(['icones', 'carregando']),
    )
  })

  it('ordena por grupo e depois por ordem', () => {
    const list = collectEntries({
      a: { default: entry('tabela', 'dados') },
      b: { default: [entry('b2', 'acoes', 2), entry('b1', 'acoes', 1)] },
      c: { default: entry('ico', 'fundamentos') },
    })
    expect(list.map((e) => e.id)).toEqual(['ico', 'b1', 'b2', 'tabela'])
  })

  it('recusa ids repetidos', () => {
    expect(() =>
      collectEntries({ a: { default: entry('x', 'acoes') }, b: { default: entry('x', 'dados') } }),
    ).toThrow(/repetido/)
  })
})

describe('página /componentes', { timeout: 30_000 }, () => {
  it('mostra os grupos no menu e avisa os que ainda não chegaram', () => {
    renderWithBrand(<CatalogPage />)
    const nav = screen.getByRole('navigation', { name: 'Componentes' })
    expect(within(nav).getByRole('link', { name: 'Ícones' })).toHaveAttribute('href', '#icones')
    expect(within(nav).getByRole('link', { name: 'Calendário' })).toHaveAttribute(
      'href',
      '#calendario',
    )
    // Todos os grupos já chegaram: nenhum aviso de "passo N" sobra no menu.
    expect(within(nav).queryByText(/^passo \d/)).not.toBeInTheDocument()
  })

  it('oferece só os temas Escuro e Claro no topo e não permite editar a marca', async () => {
    renderWithBrand(<CatalogPage entries={[]} />)
    const topo = within(screen.getByRole('banner'))
    const temas = within(topo.getByRole('group', { name: 'Tema' }))
    const escuro = temas.getByRole('button', { name: 'Escuro' })
    const claro = temas.getByRole('button', { name: 'Claro' })
    expect(temas.getAllByRole('button')).toEqual([escuro, claro])
    expect(topo.queryByLabelText('Marca')).not.toBeInTheDocument()
    expect(topo.queryByLabelText('Cor principal')).not.toBeInTheDocument()
    expect(topo.getByRole('img', { name: 'Sinergia Soft' })).toBeInTheDocument()

    await userEvent.click(claro)
    expect(claro).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.dataset.theme).toBe('light')

    await userEvent.click(escuro)
    expect(escuro).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('mostra e esconde a referência do Figma', async () => {
    const withRef: CatalogEntry = { ...entry('demo', 'acoes'), figma: ['botoes'] }
    renderWithBrand(<CatalogPage entries={[withRef]} />)
    expect(screen.getByRole('img', { name: /Referência do Figma: Botões/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Referência do Figma' }))
    expect(screen.queryByRole('img', { name: /Referência do Figma/ })).not.toBeInTheDocument()
  })

  // axe na página inteira do catálogo passa de 30 s em máquina carregada.
  it('não tem problemas de acessibilidade detectáveis', { timeout: 90_000 }, async () => {
    const { container } = renderWithBrand(<CatalogPage />)
    expect(await axeViolations(container)).toEqual([])
  })
})
