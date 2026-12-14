// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { defaultBrand } from '@ib/ui/theme/brands'
import { axeViolations, renderWithBrand } from '@/test/render'
import { BrandContext, useBrand } from '@ib/ui/theme/BrandContext'
import { brandCss } from '@ib/tema'
import { loadBrand, loadThemePreference, saveBrand } from '@ib/ui/theme/brand/storage'
import { sinergiaTokens } from '@ib/ui/theme/sinergia'
import { ThemeLab } from './ThemeLab'

describe('Tokens e marca', () => {
  it('mostra a identidade Sinergia e as cores dos dois temas', async () => {
    const { container } = renderWithBrand(<ThemeLab />)
    const logos = within(screen.getByRole('region', { name: 'Logos' }))

    expect(logos.getByRole('img', { name: 'Logo normal da Sinergia Soft' })).toHaveAttribute(
      'src',
      '/brands/sinergia-soft/logo.svg',
    )
    expect(logos.getByRole('img', { name: 'Logo negativo da Sinergia Soft' })).toHaveAttribute(
      'src',
      '/brands/sinergia-soft/logo-negativo.svg',
    )
    expect(logos.getByRole('img', { name: 'Símbolo da Sinergia Soft' })).toHaveAttribute(
      'src',
      '/brands/sinergia-soft/symbol.svg',
    )
    expect(screen.getByRole('region', { name: 'Paleta' })).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Tipografia' })).getByText('Montserrat'),
    ).toBeInTheDocument()

    const colors = within(screen.getByRole('region', { name: 'Cores' }))
    expect(colors.getAllByText(sinergiaTokens.dark['brand-primary']).length).toBeGreaterThan(0)
    expect(colors.getAllByText(sinergiaTokens.light['brand-primary']).length).toBeGreaterThan(0)
    expect(screen.queryByText('Cor principal')).not.toBeInTheDocument()
    expect(screen.queryByText('Layouts de login')).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('troca a aparência sem chamar a edição da marca ou alterar o que está salvo', async () => {
    const visitor = {
      ...defaultBrand,
      name: 'Banco Exemplo',
      colors: { ...defaultBrand.colors, primary: '#BA2028' },
    }
    saveBrand(visitor, brandCss(visitor))
    const setBrand = vi.fn()
    const updateBrand = vi.fn()

    function WithBrandSpies() {
      const value = useBrand()
      return (
        <BrandContext.Provider value={{ ...value, setBrand, updateBrand }}>
          <ThemeLab />
        </BrandContext.Provider>
      )
    }

    renderWithBrand(<WithBrandSpies />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Claro' }))

    expect(loadThemePreference()).toBe('light')
    expect(loadBrand()).toEqual(visitor)
    expect(setBrand).not.toHaveBeenCalled()
    expect(updateBrand).not.toHaveBeenCalled()
  })
})
