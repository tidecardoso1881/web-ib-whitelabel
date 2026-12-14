// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { AppBackground } from '@/components/brand/AppBackground'
import { renderWithBrand } from '@/test/render'
import { SinergiaScope } from './SinergiaScope'
import { SinergiaThemeControl } from './SinergiaThemeControl'
import { sinergiaTokens } from './sinergia'

afterEach(() => localStorage.clear())

it('aplica variáveis Sinergia nos dois temas somente dentro do escopo', () => {
  const { container } = renderWithBrand(
    <>
      <main>Marca do visitante</main>
      <SinergiaScope>
        <AppBackground />
        <SinergiaThemeControl />
      </SinergiaScope>
    </>,
  )

  const scope = container.querySelector('.ib-sinergia')
  if (!scope) throw new Error('Escopo Sinergia ausente')
  const primary = '--ib-brand-primary'
  expect(getComputedStyle(scope).getPropertyValue(primary)).toBe(
    sinergiaTokens.dark['brand-primary'],
  )
  expect(getComputedStyle(document.documentElement).getPropertyValue(primary)).toBe('#b5b5b5')
  expect(scope.querySelector('.bg-linear-to-br')).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Claro' }))
  expect(getComputedStyle(scope).getPropertyValue(primary)).toBe(
    sinergiaTokens.light['brand-primary'],
  )
  expect(getComputedStyle(document.documentElement).getPropertyValue(primary)).not.toBe(
    sinergiaTokens.light['brand-primary'],
  )
  expect(localStorage.getItem('ib-brand-v2')).toBeNull()
})
