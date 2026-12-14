// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '@ib/ui/test/render'
import { Checkbox } from './Checkbox'
import { ChipGroup, FilterChip } from './ChipGroup'
import { SelectAllDemo } from './controles.demos'
import { RadioGroup } from './RadioGroup'
import { Switch } from './Switch'
import { Tabs } from './Tabs'

describe('Checkbox', () => {
  it('marca pelo nome e liga a descrição', async () => {
    const { container } = render(<Checkbox label="Aceito" description="Leia os termos" />)
    const box = screen.getByRole('checkbox', { name: 'Aceito' })
    expect(box).toHaveAccessibleDescription('Leia os termos')
    await userEvent.click(screen.getByText('Aceito'))
    expect(box).toBeChecked()
    expect(await axeViolations(container)).toEqual([])
  })

  it('selecionar tudo mostra "alguns" e marca todos', async () => {
    render(<SelectAllDemo />)
    const all = screen.getByRole('checkbox', { name: 'Selecionar tudo' })
    expect(all).toHaveAttribute('aria-checked', 'mixed')
    await userEvent.click(all)
    expect(
      screen.getAllByRole('checkbox').every((c) => c.getAttribute('aria-checked') === 'true'),
    ).toBe(true)
  })
})

describe('RadioGroup', () => {
  it('escolhe uma opção e respeita a desabilitada', async () => {
    const { container } = render(
      <RadioGroup
        label="Conta"
        defaultValue="a"
        options={[
          { value: 'a', label: 'Corrente' },
          { value: 'b', label: 'Poupança' },
          { value: 'c', label: 'Salário', disabled: true },
        ]}
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'Conta' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Poupança' }))
    expect(screen.getByRole('radio', { name: 'Poupança' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Salário' })).toBeDisabled()
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('Switch', () => {
  it('liga e desliga', async () => {
    const { container } = render(<Switch label="Avisos" />)
    const sw = screen.getByRole('switch', { name: 'Avisos' })
    await userEvent.click(sw)
    expect(sw).toBeChecked()
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('Tabs', () => {
  it('mostra o conteúdo da aba escolhida', async () => {
    render(
      <Tabs
        label="Boletos"
        items={[
          { value: 'a', label: 'Abertos', content: 'Lista aberta' },
          { value: 'b', label: 'Pagos', content: 'Lista paga' },
        ]}
      />,
    )
    expect(screen.getByRole('tablist', { name: 'Boletos' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Pagos' }))
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Lista paga')
  })
})

describe('ChipGroup', () => {
  it('escolha única não fica vazia', async () => {
    function H() {
      const [v, setV] = useState('ted')
      return (
        <ChipGroup
          label="Tipo"
          value={v}
          onValueChange={setV}
          options={[
            { value: 'ted', label: 'TED' },
            { value: 'pix', label: 'PIX' },
          ]}
        />
      )
    }
    render(<H />)
    const ted = screen.getByRole('radio', { name: 'TED' })
    await userEvent.click(ted)
    expect(ted).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'PIX' }))
    expect(screen.getByRole('radio', { name: 'PIX' })).toBeChecked()
  })

  it('filtro tem botão de remover com nome', () => {
    render(<FilterChip label="Pago" onRemove={() => {}} />)
    expect(screen.getByRole('button', { name: 'Remover filtro Pago' })).toBeInTheDocument()
  })
})
