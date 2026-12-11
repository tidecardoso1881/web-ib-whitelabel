// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EmptyState } from '@/components/feedback/EmptyState'
import { NotificationBell } from '@/components/feedback/NotificationBell'
import { Skeleton, SkeletonGroup } from '@/components/feedback/Skeleton'
import { axeViolations, renderWithBrand } from '@/test/render'
import { shufflePairs } from './keyPairs'
import { PasswordDialog } from './PasswordDialog'
import { TokenDialog } from './TokenDialog'

const items = [
  { id: 'a', title: 'Pix agendado', message: 'Sai amanhã.' },
  { id: 'b', title: 'Limite atualizado', message: 'Ajustado hoje.' },
]

describe('Sino de notificações', () => {
  it('diz quantas há, abre a lista e marca como lida', async () => {
    const user = userEvent.setup()
    const onMarkRead = vi.fn()
    const onSeeAll = vi.fn()
    const { container } = render(
      <NotificationBell
        items={items}
        onMarkRead={onMarkRead}
        onOpen={vi.fn()}
        onSeeAll={onSeeAll}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Notificações, 2 novas' }))
    const list = screen.getByRole('dialog', { name: 'Notificações novas' })
    await user.click(within(list).getByRole('button', { name: 'Marcar como lida: Pix agendado' }))
    expect(onMarkRead).toHaveBeenCalledWith('a')
    await user.click(within(list).getByRole('button', { name: /Ver todas as notificações/ }))
    expect(onSeeAll).toHaveBeenCalled()
    expect(await axeViolations(container)).toEqual([])
  })

  it('sem nada novo, não mostra número', () => {
    render(<NotificationBell items={[]} onMarkRead={vi.fn()} onOpen={vi.fn()} onSeeAll={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Notificações, nenhuma nova' })).toHaveTextContent('')
  })
})

describe('Estados vazio, erro e carregando', () => {
  it('erro é anunciado na hora; esqueleto avisa uma vez', async () => {
    const { container } = render(
      <>
        <EmptyState kind="erro" title="Não carregou" />
        <EmptyState title="Nada aqui" />
        <SkeletonGroup label="Carregando a Home">
          <Skeleton className="h-4" />
          <Skeleton className="h-4" />
        </SkeletonGroup>
      </>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Não carregou')
    expect(screen.getByText('Carregando a Home…')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('Senha com teclado virtual', () => {
  it('embaralha os 10 números em 5 pares sem repetir', () => {
    const pairs = shufflePairs()
    expect(pairs).toHaveLength(5)
    expect(pairs.flat().sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  it('libera Confirmar só com 6 teclas e envia as teclas tocadas', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<PasswordDialog open onOpenChange={vi.fn()} onConfirm={onConfirm} shuffle={false} />)
    const dialog = screen.getByRole('dialog', { name: 'Senha eletrônica' })
    const confirm = within(dialog).getByRole('button', { name: 'Confirmar' })
    const key = within(dialog).getByRole('button', { name: '2 ou 3' })
    for (let i = 0; i < 5; i++) await user.click(key)
    expect(confirm).toBeDisabled()
    expect(screen.getByText('5 de 6 dígitos')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Apagar o último dígito' }))
    expect(screen.getByText('4 de 6 dígitos')).toBeInTheDocument()
    await user.click(key)
    await user.click(within(dialog).getByRole('button', { name: '8 ou 9' }))
    expect(within(dialog).getByRole('button', { name: '0 ou 1' })).toBeDisabled()
    await user.click(confirm)
    expect(onConfirm).toHaveBeenCalledWith([
      [2, 3],
      [2, 3],
      [2, 3],
      [2, 3],
      [2, 3],
      [8, 9],
    ])
    expect(await axeViolations(dialog)).toEqual([])
  })
})

describe('Token', () => {
  it('anda sozinho, aceita colar e usa o nome da marca', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    renderWithBrand(<TokenDialog open onOpenChange={vi.fn()} onConfirm={onConfirm} />)
    const dialog = screen.getByRole('dialog', { name: 'Autenticação' })
    expect(dialog).toHaveAccessibleDescription(/no seu aplicativo Sinergia Soft/)
    const first = within(dialog).getByRole('textbox', { name: 'Número 1 de 6' })
    expect(first).toHaveFocus()
    await user.keyboard('12')
    expect(within(dialog).getByRole('textbox', { name: 'Número 3 de 6' })).toHaveFocus()
    await user.keyboard('{Backspace}')
    expect(within(dialog).getByRole('textbox', { name: 'Número 2 de 6' })).toHaveFocus()
    await user.click(first)
    await user.paste('987654')
    await user.click(within(dialog).getByRole('button', { name: 'Autenticar' }))
    expect(onConfirm).toHaveBeenCalledWith('987654')
    expect(await axeViolations(dialog)).toEqual([])
  })
})
