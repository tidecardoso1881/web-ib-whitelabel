// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '@ib/ui/test/render'
import {
  ActionsMenuDemo,
  ChoicePopoverDemo,
  ConfirmDemo,
  ModalDemo,
  SheetDemo,
  TooltipDemo,
} from './sobreposicoes.demos'

describe('ConfirmDialog', () => {
  it('abre com o foco em voltar e confirma', async () => {
    render(<ConfirmDemo />)
    await userEvent.click(screen.getByRole('button', { name: 'Excluir grupo de pagadores' }))
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveAccessibleName('Tem certeza que deseja excluir este grupo de pagadores?')
    expect(screen.getByRole('button', { name: 'Não, voltar' })).toHaveFocus()
    expect(await axeViolations(dialog)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Sim, excluir' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByRole('status')).toHaveTextContent('Grupo excluído')
  })
})

describe('Modal', () => {
  it('fecha com Esc e devolve o foco', async () => {
    render(<ModalDemo />)
    const opener = screen.getByRole('button', { name: 'Exportar relatório' })
    await userEvent.click(opener)
    expect(screen.getByRole('dialog', { name: 'Exportar relatório' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(opener).toHaveFocus())
  })
})

describe('Sheet', () => {
  it('mostra os detalhes como lista de nome e valor', async () => {
    render(<SheetDemo />)
    await userEvent.click(screen.getByRole('button', { name: 'Ver pagador' }))
    const dialog = screen.getByRole('dialog', { name: 'Pagador' })
    expect(screen.getByText('Nome / Razão social').tagName).toBe('DT')
    expect(await axeViolations(dialog)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Fechar painel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('ActionsMenu', () => {
  it('abre pelo teclado e escolhe uma ação', async () => {
    render(<ActionsMenuDemo />)
    const trigger = screen.getByRole('button', { name: 'Mais ações do boleto 00123' })
    trigger.focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Copiar código' }))
    expect(screen.getByRole('status')).toHaveTextContent('Código copiado')
  })
})

describe('ChoicePopover', () => {
  it('escolhe e segue', async () => {
    render(<ChoicePopoverDemo />)
    await userEvent.click(screen.getByRole('button', { name: 'Comprovantes' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Enviar por e-mail' }))
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Enviando por e-mail')
  })
})

describe('Tooltip', () => {
  it('aparece com o foco do teclado', async () => {
    render(<TooltipDemo />)
    await userEvent.tab()
    await userEvent.tab()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('R$ 2,50 por boleto pago')
  })
})
