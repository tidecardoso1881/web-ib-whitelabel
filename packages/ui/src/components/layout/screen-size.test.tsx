// @vitest-environment jsdom
import { act, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { axeViolations, renderWithBrand } from '@ib/ui/test/render'
import { ScreenSizeGuard } from './ScreenSizeGuard'

/** Simula a largura da tela pelo matchMedia, avisando os ouvintes quando muda. */
function fakeScreen(wide: boolean) {
  const listeners = new Set<() => void>()
  const mq = {
    get matches() {
      return wide
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }
  window.matchMedia = (() => mq) as unknown as typeof window.matchMedia
  return (next: boolean) => {
    wide = next
    listeners.forEach((fn) => fn())
  }
}

afterEach(() => {
  // @ts-expect-error volta ao jsdom sem matchMedia
  delete window.matchMedia
})

describe('H3.6 Aviso de tela pequena', () => {
  it('H3.6-a tela estreita mostra o aviso no lugar da página', async () => {
    fakeScreen(false)
    const { container } = renderWithBrand(
      <ScreenSizeGuard>
        <p>Página</p>
      </ScreenSizeGuard>,
    )
    expect(screen.getByRole('heading', { name: /computador e tablet/i })).toBeInTheDocument()
    expect(screen.queryByText('Página')).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H3.6-b ao alargar, a página aparece sem recarregar', () => {
    const resize = fakeScreen(false)
    renderWithBrand(
      <ScreenSizeGuard>
        <p>Página</p>
      </ScreenSizeGuard>,
    )
    act(() => resize(true))
    expect(screen.getByText('Página')).toBeInTheDocument()
  })
})
