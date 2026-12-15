// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '@ib/ui/test/render'
import { Alert } from './Alert'
import { Badge } from './Badge'
import { ToastDemo } from './feedback.demos'
import { HelpCard } from './HelpCard'
import { Highlight } from './Highlight'

describe('Toast', () => {
  it('mostra o aviso e fecha pelo X', async () => {
    render(<ToastDemo />)
    await userEvent.click(screen.getByRole('button', { name: 'Aviso com texto' }))
    expect(await screen.findByText('Cadastro enviado para análise.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }))
    expect(screen.queryByText('Cadastro enviado para análise.')).not.toBeInTheDocument()
  })
})

describe('Alert', () => {
  it('erro é anunciado e diz o tipo sem depender da cor', async () => {
    const { container } = render(<Alert tone="erro" title="Remessa recusada" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Erro: Remessa recusada')
    expect(await axeViolations(container)).toEqual([])
  })

  it('info é um status, não interrompe', () => {
    render(<Alert title="PIX agendado" />)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})

describe('Badge, Highlight e HelpCard', () => {
  it('são acessíveis', async () => {
    const { container } = render(
      <>
        <Badge tone="sucesso">Pago</Badge>
        <Highlight action="Clique aqui para conferir" href="#x">
          Você tem boletos a receber.
        </Highlight>
        <HelpCard>Explicação</HelpCard>
      </>,
    )
    expect(screen.getByRole('link')).toHaveAccessibleName(
      'Você tem boletos a receber. Clique aqui para conferir',
    )
    expect(await axeViolations(container)).toEqual([])
  })

  it('ajuda abre e fecha', async () => {
    render(<HelpCard>Explicação da tela</HelpCard>)
    const trigger = screen.getByRole('button', { name: 'Ficou com alguma dúvida?' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(trigger)
    expect(screen.getByText('Explicação da tela')).toBeVisible()
  })
})
