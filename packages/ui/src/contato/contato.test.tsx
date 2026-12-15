// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axeViolations, renderWithBrand } from '@ib/ui/test/render'
import { ContactForm } from './ContactForm'
import { ContatoLauncher } from './ContatoLauncher'
import { mascararTelefone } from './mascararTelefone'
import { linkDaMarca } from './linkMarca'
import { CHAVE_LEAD_ENVIADO, demoSender, EMAIL_QUE_FALHA, type LeadSender } from './leadSender'

const botao = () => screen.getByRole('button', { name: 'Quero o meu banco' })

async function preencher(user: ReturnType<typeof userEvent.setup>, email = 'ana@empresa.com') {
  await user.type(screen.getByRole('textbox', { name: 'Nome' }), 'Ana Souza')
  await user.type(screen.getByRole('textbox', { name: 'Empresa' }), 'Loja Exemplo')
  await user.type(screen.getByRole('textbox', { name: 'E-mail' }), email)
}

beforeEach(() => {
  sessionStorage.clear()
})

describe('H13.1 Botão "Quero o meu banco"', () => {
  it('H13.1-a mostra o botão fixo, fora do fluxo e abaixo dos painéis', () => {
    renderWithBrand(<ContatoLauncher />)
    expect(botao().parentElement).toHaveClass('fixed', 'z-30')
  })

  it('H13.1-b abre o painel com o formulário sem trocar de rota', async () => {
    const user = userEvent.setup()
    renderWithBrand(<ContatoLauncher />)
    await user.click(botao())
    const painel = await screen.findByRole('dialog', { name: 'Quero o meu banco' })
    expect(painel).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nome' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/')
  })
})

describe('H13.2 Formulário', () => {
  it('H13.2-a mostra os campos e marca os obrigatórios', () => {
    renderWithBrand(<ContactForm onEnviado={() => {}} />)
    for (const nome of ['Nome', 'Empresa', 'E-mail']) {
      expect(screen.getByRole('textbox', { name: nome })).toBeRequired()
    }
    for (const nome of ['Cargo (opcional)', 'Telefone (opcional)', 'Mensagem (opcional)']) {
      expect(screen.getByRole('textbox', { name: nome })).not.toBeRequired()
    }
    expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveAttribute('inputmode', 'email')
    expect(screen.getByRole('textbox', { name: 'Telefone (opcional)' })).toHaveAttribute(
      'inputmode',
      'tel',
    )
  })

  it('H13.2-b mostra o erro no campo e leva o foco ao primeiro inválido', async () => {
    const user = userEvent.setup()
    renderWithBrand(<ContactForm onEnviado={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(screen.getByText('Informe seu nome')).toBeInTheDocument()
    expect(screen.getByText('Informe a empresa')).toBeInTheDocument()
    expect(screen.getByText('Informe um e-mail válido')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nome' })).toHaveFocus())
  })

  it('H13.2-b e-mail inválido recebe o erro e o foco', async () => {
    const user = userEvent.setup()
    renderWithBrand(<ContactForm onEnviado={() => {}} />)
    await user.type(screen.getByRole('textbox', { name: 'Nome' }), 'Ana')
    await user.type(screen.getByRole('textbox', { name: 'Empresa' }), 'Loja')
    await user.type(screen.getByRole('textbox', { name: 'E-mail' }), 'ana@')
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveFocus())
    expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveAttribute('aria-invalid', 'true')
  })

  it('H13.2-c avisa que o link do banco vai junto e o envia no pedido', async () => {
    const user = userEvent.setup()
    const send = vi.fn<LeadSender['send']>().mockResolvedValue()
    renderWithBrand(
      <ContactForm
        linkMarca="https://site.exemplo/#marca=abc"
        sender={{ send }}
        onEnviado={() => {}}
      />,
    )
    expect(screen.getByText(/O link do seu banco vai junto/)).toBeInTheDocument()
    await preencher(user)
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send.mock.calls[0][0]).toMatchObject({
      nome: 'Ana Souza',
      linkMarca: 'https://site.exemplo/#marca=abc',
      consentimento: true,
    })
  })

  it('H13.2-d sem o consentimento marcado, não envia', async () => {
    const user = userEvent.setup()
    const send = vi.fn<LeadSender['send']>().mockResolvedValue()
    renderWithBrand(<ContactForm sender={{ send }} onEnviado={() => {}} />)
    await preencher(user)
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(screen.getByText('Marque para podermos falar com você')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('checkbox')).toHaveFocus())
    expect(send).not.toHaveBeenCalled()
  })

  it('telefone ganha máscara e o campo-isca preenchido não envia nada', async () => {
    const user = userEvent.setup()
    const send = vi.fn<LeadSender['send']>().mockResolvedValue()
    const enviado = vi.fn()
    const { container } = renderWithBrand(<ContactForm sender={{ send }} onEnviado={enviado} />)
    await user.type(screen.getByRole('textbox', { name: 'Telefone (opcional)' }), '11912345678')
    expect(screen.getByRole('textbox', { name: 'Telefone (opcional)' })).toHaveValue(
      '(11) 91234-5678',
    )
    expect(mascararTelefone('1134567890')).toBe('(11) 3456-7890')
    await preencher(user)
    await user.click(screen.getByRole('checkbox'))
    const isca = container.querySelector<HTMLInputElement>('input[name="site"]')!
    fireEvent.change(isca, { target: { value: 'spam' } })
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(send).not.toHaveBeenCalled()
    expect(enviado).toHaveBeenCalled()
  })

  it('não tem violações de acessibilidade', async () => {
    const { container } = renderWithBrand(<ContactForm onEnviado={() => {}} />)
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('H13.3 Confirmação', () => {
  it('H13.3-a mostra "Recebemos seu pedido" e o próximo passo', async () => {
    const user = userEvent.setup()
    renderWithBrand(<ContatoLauncher />)
    await user.click(botao())
    await preencher(user)
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(
      await screen.findByText('Recebemos seu pedido', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(screen.getByText(/em até 1 dia útil/)).toBeInTheDocument()
    expect(sessionStorage.getItem(CHAVE_LEAD_ENVIADO)).not.toBeNull()
  })

  it('H13.3-b quando o envio falha, mantém os dados e deixa tentar de novo', async () => {
    const user = userEvent.setup()
    renderWithBrand(<ContactForm sender={demoSender} onEnviado={() => {}} />)
    await preencher(user, EMAIL_QUE_FALHA)
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(
      await screen.findByText('Não conseguimos enviar o seu pedido', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nome' })).toHaveValue('Ana Souza')
    expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveValue(EMAIL_QUE_FALHA)
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeEnabled()
  })

  it('H13.3-c ao reabrir depois de enviar, diz que já foi enviado e deixa mandar outra', async () => {
    sessionStorage.setItem(CHAVE_LEAD_ENVIADO, '{}')
    const user = userEvent.setup()
    renderWithBrand(<ContatoLauncher />)
    await user.click(botao())
    expect(await screen.findByText('Seu pedido já foi enviado')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Enviar outra mensagem' }))
    expect(screen.getByRole('textbox', { name: 'Nome' })).toBeInTheDocument()
  })
})

describe('Retorno do P00d', () => {
  it('H13.2-f o link da marca vai para /entrar e mantém só o #marca', () => {
    expect(linkDaMarca('https://site.exemplo/banco/extrato?x=1#marca=abc_-9')).toBe(
      'https://site.exemplo/entrar#marca=abc_-9',
    )
    expect(linkDaMarca('https://site.exemplo/montar#marca=zz')).toBe(
      'https://site.exemplo/entrar#marca=zz',
    )
  })

  it('H13.3-d o erro do consentimento é a descrição do checkbox, sem violações de acessibilidade', async () => {
    const user = userEvent.setup()
    const { container } = renderWithBrand(<ContactForm onEnviado={() => {}} />)
    await preencher(user)
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    const caixa = screen.getByRole('checkbox')
    await waitFor(() => expect(caixa).toHaveFocus())
    expect(caixa).toHaveAccessibleDescription('Marque para podermos falar com você')
    expect(await axeViolations(container)).toEqual([])
  })
})
