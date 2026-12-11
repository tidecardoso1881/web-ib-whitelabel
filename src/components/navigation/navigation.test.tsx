// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { SideNav } from './SideNav'

function Harness() {
  const [expanded, setExpanded] = useState(false)
  const [active, setActive] = useState('home')
  return (
    <SideNav
      expanded={expanded}
      onExpandedChange={setExpanded}
      activeId={active}
      onSelect={setActive}
    />
  )
}

describe('menu lateral', () => {
  it('marca a página atual e troca ao clicar', async () => {
    render(<Harness />)
    expect(screen.getByRole('button', { name: 'Início' })).toHaveAttribute('aria-current', 'page')
    await userEvent.click(screen.getByRole('button', { name: 'Cobrança' }))
    expect(screen.getByRole('button', { name: 'Cobrança' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Início' })).not.toHaveAttribute('aria-current')
  })

  it('abre e fecha pelo botão do pé', async () => {
    render(<Harness />)
    const abrir = screen.getByRole('button', { name: 'Abrir menu' })
    expect(abrir).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(abrir)
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByText('Extrato')).toBeVisible()
  })
})
