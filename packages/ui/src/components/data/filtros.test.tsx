// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '@ib/ui/test/render'
import { AccordionDemo, FilterSheetDemo } from './filtros.demos'

describe('Sanfona', () => {
  it('abre uma seção por vez e passa no axe', async () => {
    const user = userEvent.setup()
    const { container } = render(<AccordionDemo />)
    const taxas = screen.getByRole('button', { name: 'Quais são as taxas do boleto?' })
    const prazo = screen.getByRole('button', { name: 'Em quanto tempo o pagamento cai na conta?' })
    expect(taxas).toHaveAttribute('aria-expanded', 'true')
    await user.click(prazo)
    expect(prazo).toHaveAttribute('aria-expanded', 'true')
    expect(taxas).toHaveAttribute('aria-expanded', 'false')
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('Painel de filtros', () => {
  it('abre pela direita, filtra e mostra os chips', async () => {
    const user = userEvent.setup()
    render(<FilterSheetDemo />)
    const opener = screen.getByRole('button', { name: 'Filtros' })
    await user.click(opener)
    const panel = screen.getByRole('dialog', { name: 'Filtros' })
    await user.click(within(panel).getByRole('button', { name: 'Situação' }))
    await user.click(within(panel).getByRole('checkbox', { name: 'Vencido' }))
    await user.click(within(panel).getByRole('button', { name: /Filtrar/ }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Período: Últimos 30 dias')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remover filtro Vencido' })).toBeInTheDocument()
    expect(opener).toHaveFocus()
  })
})
