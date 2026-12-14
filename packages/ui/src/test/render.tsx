import { render, type RenderOptions } from '@testing-library/react'
import axe from 'axe-core'
import type { ReactElement, ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'

/** Renderiza com a marca e o roteador, como na aplicação. */
export function renderWithBrand(ui: ReactElement, options?: RenderOptions) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter>
        <BrandProvider>{children}</BrandProvider>
      </MemoryRouter>
    )
  }
  return render(ui, { wrapper: Wrapper, ...options })
}

/**
 * Roda o axe (acessibilidade) e devolve as violações. O jsdom não calcula cores,
 * então o contraste é checado nos testes de tokens, não aqui.
 */
export async function axeViolations(container: Element) {
  const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
  return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)
}
