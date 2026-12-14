// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axeViolations } from '@ib/ui/test/render'
import { CopyButton } from './CopyButton'
import {
  ExpandableTableDemo,
  PaginationDemo,
  PeriodFilterDemo,
  SelectableTableDemo,
} from './dados.demos'
import { maskDate, parseDate, presetRange } from './dates'

describe('datas', () => {
  it('põe as barras e recusa datas que não existem', () => {
    expect(maskDate('15082026')).toBe('15/08/2026')
    expect(maskDate('1a5')).toBe('15')
    expect(parseDate('31/02/2026')).toBeUndefined()
    expect(parseDate('15/08/2026')?.getMonth()).toBe(7)
  })

  it('conta os períodos prontos a partir de hoje', () => {
    const hoje = new Date(2026, 11, 11, 15)
    const { from, to } = presetRange('7', hoje)
    expect(from.getDate()).toBe(5)
    expect(to.getDate()).toBe(11)
  })
})

describe('Tabela', () => {
  it('seleciona tudo, mostra as ações em lote e passa no axe', async () => {
    const user = userEvent.setup()
    const { container } = render(<SelectableTableDemo />)
    const table = screen.getByRole('table', { name: 'Boletos pendentes' })
    expect(within(table).getAllByRole('row')).toHaveLength(11) // cabeçalho + 10
    await user.click(screen.getByRole('checkbox', { name: 'Selecionar tudo' }))
    expect(screen.getByText('32 selecionados')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Aprovar selecionados/ }))
    expect(screen.getByRole('status')).toHaveTextContent('32 aprovados')
    expect(screen.queryByText(/selecionados$/)).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('ordena pela coluna e avisa com aria-sort', async () => {
    const user = userEvent.setup()
    render(<SelectableTableDemo />)
    const header = screen.getByRole('columnheader', { name: /Usuário/ })
    await user.click(within(header).getByRole('button'))
    expect(header).toHaveAttribute('aria-sort', 'ascending')
    const firstRow = screen.getAllByRole('row')[1]
    expect(firstRow).toHaveTextContent('Ana Ribeiro')
    await user.click(within(header).getByRole('button'))
    expect(header).toHaveAttribute('aria-sort', 'descending')
    expect(screen.getAllByRole('row')[1]).toHaveTextContent('Elisa Rocha')
  })

  it('abre os detalhes da linha embaixo', async () => {
    const user = userEvent.setup()
    render(<ExpandableTableDemo />)
    const toggle = screen.getByRole('button', { name: 'Abrir detalhes de Vencidos' })
    await user.click(toggle)
    expect(screen.getByRole('button', { name: 'Fechar detalhes de Vencidos' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByText('Ticket médio')).toBeInTheDocument()
  })
})

describe('Paginação', () => {
  it('anda pelas páginas e marca a atual', async () => {
    const user = userEvent.setup()
    render(<PaginationDemo />)
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Próxima página' }))
    expect(screen.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText(/26 - 50/)).toBeInTheDocument()
  })
})

describe('Copiar na célula', () => {
  it('copia e avisa', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<CopyButton text="123-4" label="nosso número 123-4" />)
    await user.click(screen.getByRole('button', { name: 'Copiar nosso número 123-4' }))
    expect(writeText).toHaveBeenCalledWith('123-4')
    expect(screen.getByRole('status')).toHaveTextContent('Copiado')
  })
})

describe('Filtro de período', () => {
  // Ao escolher "Personalizado", Início e Fim já vêm com o período anterior; o teste apaga e digita.
  it('abre Início e Fim, digita as datas e aplica o chip', async () => {
    const user = userEvent.setup()
    const { container } = render(<PeriodFilterDemo />)
    await user.click(screen.getByRole('radio', { name: 'Personalizado' }))
    await user.clear(screen.getByRole('textbox', { name: 'Início' }))
    await user.type(screen.getByRole('textbox', { name: 'Início' }), '01112026')
    await user.clear(screen.getByRole('textbox', { name: 'Fim' }))
    await user.type(screen.getByRole('textbox', { name: 'Fim' }), '10112026')
    expect(screen.getByRole('textbox', { name: 'Início' })).toHaveValue('01/11/2026')
    await user.click(screen.getByRole('button', { name: /Filtrar/ }))
    expect(screen.getByText('Período: 01/11/2026 a 10/11/2026')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('não filtra com uma data pela metade', async () => {
    const user = userEvent.setup()
    render(<PeriodFilterDemo />)
    await user.click(screen.getByRole('radio', { name: 'Personalizado' }))
    await user.type(screen.getByRole('textbox', { name: 'Fim' }), '{Backspace}{Backspace}')
    expect((screen.getByRole('textbox', { name: 'Fim' }) as HTMLInputElement).value).toMatch(
      /^\d{2}\/\d{2}\/\d{2}$/,
    )
    expect(screen.getByRole('button', { name: /Filtrar/ })).toBeDisabled()
  })

  it('avisa quando o fim vem antes do início', async () => {
    const user = userEvent.setup()
    render(<PeriodFilterDemo />)
    await user.click(screen.getByRole('radio', { name: 'Personalizado' }))
    await user.clear(screen.getByRole('textbox', { name: 'Início' }))
    await user.type(screen.getByRole('textbox', { name: 'Início' }), '10112026')
    await user.clear(screen.getByRole('textbox', { name: 'Fim' }))
    await user.type(screen.getByRole('textbox', { name: 'Fim' }), '01112026')
    expect(screen.getByText('O fim vem antes do início')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Filtrar/ })).toBeDisabled()
  })
})
