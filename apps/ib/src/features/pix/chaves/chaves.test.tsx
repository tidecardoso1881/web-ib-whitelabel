// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { chooseAccount, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { addChave, readPix, removeChave, resetPix } from '@/demo/pix'
import { pixRoutes } from '../PixRoutes'
import { LIMITE_CHAVES_PJ, chaveRepetida, validarNovaChave } from './regras'

const atlas = demoUser.contas[0]

function App({ start = '/banco/pix/chaves' }: { start?: string }) {
  const router = createMemoryRouter(
    [
      { path: '/banco', children: [pixRoutes, { path: '*', element: <p>Outra área</p> }] },
      { path: '/banco/em-breve/:area', element: <p>Em breve</p> },
    ],
    { initialEntries: [start] },
  )
  return (
    <BrandProvider>
      <RouterProvider router={router} />
    </BrandProvider>
  )
}

/** Senha (6 toques) e token aceito, como na demonstração. */
async function autorizar(user: UserEvent, token = '123456') {
  const senha = await screen.findByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = within(senha).getAllByRole('button', { name: /^\d ou \d$/ })[0]
  for (let i = 0; i < 6; i++) await user.click(tecla)
  await user.click(within(senha).getByRole('button', { name: 'Confirmar' }))
  const dialogToken = await screen.findByRole('dialog', { name: 'Autenticação' })
  await user.click(within(dialogToken).getByRole('textbox', { name: 'Número 1 de 6' }))
  await user.paste(token)
  await user.click(within(dialogToken).getByRole('button', { name: 'Autenticar' }))
}

const lista = () => screen.getByRole('region', { name: 'Chaves desta conta' })

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount(atlas.id)
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  resetPix(atlas.id)
})

describe('E6 Pix · H6.6 Minhas chaves', () => {
  it('H6.6-a lista as chaves com tipo, valor, data e copiar, e quantas ainda cabem', async () => {
    const { container } = render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Minhas chaves' })).toBeInTheDocument()
    const itens = within(lista()).getAllByRole('listitem')
    expect(itens).toHaveLength(3)
    expect(within(itens[0]).getByText('CNPJ')).toBeInTheDocument()
    expect(within(itens[0]).getByText(atlas.cnpj)).toBeInTheDocument()
    expect(within(itens[0]).getByText(/^Cadastrada em \d{2}\/\d{2}\/\d{4}$/)).toBeInTheDocument()
    expect(
      within(itens[0]).getByRole('button', { name: `Copiar chave CNPJ ${atlas.cnpj}` }),
    ).toBeInTheDocument()
    expect(screen.getByText(/3 de 20 chaves cadastradas\. .*17 chaves\./)).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.6-b cadastra um e-mail com senha e token e a chave vai para a tela inicial', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Cadastrar chave' }))
    const modal = screen.getByRole('dialog', { name: 'Cadastrar chave Pix' })
    expect(await axeViolations(modal)).toEqual([])
    await user.type(
      within(modal).getByLabelText('Endereço de e-mail'),
      'Vendas@Atlas.exemplo.com.br',
    )
    await user.click(within(modal).getByRole('button', { name: 'Continuar' }))
    await autorizar(user)
    expect(await within(lista()).findByText('vendas@atlas.exemplo.com.br')).toBeInTheDocument()
    expect(readPix(atlas.id)?.chaves.some((c) => c.valor === 'vendas@atlas.exemplo.com.br')).toBe(
      true,
    )
  })

  it('H6.6-b cadastra celular com máscara e chave aleatória', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Cadastrar chave' }))
    let modal = screen.getByRole('dialog', { name: 'Cadastrar chave Pix' })
    await user.click(within(modal).getByRole('radio', { name: 'Celular' }))
    await user.type(within(modal).getByLabelText('Número de celular'), '21987654321')
    expect(within(modal).getByLabelText('Número de celular')).toHaveValue('(21) 98765-4321')
    await user.click(within(modal).getByRole('button', { name: 'Continuar' }))
    await autorizar(user)
    expect(await within(lista()).findByText('(21) 98765-4321')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cadastrar chave' }))
    modal = screen.getByRole('dialog', { name: 'Cadastrar chave Pix' })
    await user.click(within(modal).getByRole('radio', { name: 'Aleatória' }))
    await user.click(within(modal).getByRole('button', { name: 'Continuar' }))
    await autorizar(user)
    await waitFor(() => expect(within(lista()).getAllByText('Aleatória')).toHaveLength(1))
  })

  it('H6.6-b recusa chave inválida, repetida e CNPJ que já existe, com o motivo', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Cadastrar chave' }))
    const modal = screen.getByRole('dialog', { name: 'Cadastrar chave Pix' })
    const email = within(modal).getByLabelText('Endereço de e-mail')
    await user.type(email, 'sem-arroba')
    await user.click(within(modal).getByRole('button', { name: 'Continuar' }))
    expect(email).toHaveAccessibleDescription(/E-mail inválido/)

    await user.clear(email)
    await user.type(email, 'PIX@atlas.exemplo.com.br')
    await user.click(within(modal).getByRole('button', { name: 'Continuar' }))
    expect(email).toHaveAccessibleDescription(/já está cadastrada/)

    await user.click(within(modal).getByRole('radio', { name: 'CNPJ' }))
    await user.click(within(modal).getByRole('button', { name: 'Continuar' }))
    expect(within(modal).getByRole('alert')).toHaveTextContent('já está cadastrada')
    expect(screen.queryByRole('dialog', { name: 'Senha eletrônica' })).not.toBeInTheDocument()
  })

  it('H6.6-b CNPJ só pode ser o da empresa', () => {
    const chaves = readPix(atlas.id)?.chaves ?? []
    expect(validarNovaChave(chaves, atlas, 'cnpj', '44.555.666/0001-81')).toEqual({
      ok: false,
      erro: 'A chave CNPJ só pode ser o CNPJ da empresa desta conta.',
    })
    expect(chaveRepetida(chaves, 'celular', '+5511900000000')).toBe(true)
  })

  it('H6.6-c excluir pede confirmação e a chave sai da lista e da tela inicial', async () => {
    const user = userEvent.setup()
    render(<App />)
    const valor = '(11) 90000-0000'
    await user.click(screen.getByRole('button', { name: `Excluir chave Celular ${valor}` }))
    const confirma = screen.getByRole('alertdialog', {
      name: 'Tem certeza que deseja excluir esta chave Pix?',
    })
    await user.click(within(confirma).getByRole('button', { name: 'Não, voltar' }))
    expect(within(lista()).getByText(valor)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: `Excluir chave Celular ${valor}` }))
    await user.click(screen.getByRole('button', { name: 'Sim, excluir' }))
    expect(within(lista()).queryByText(valor)).not.toBeInTheDocument()
    expect(readPix(atlas.id)?.chaves.some((c) => c.valor === valor)).toBe(false)
  })

  it('H6.6-d portabilidade aparece "em andamento", sem copiar nem compartilhar', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Trazer de outro banco' }))
    const modal = screen.getByRole('dialog', { name: 'Trazer chave de outro banco' })
    expect(within(modal).queryByRole('radio', { name: 'Aleatória' })).not.toBeInTheDocument()
    await user.type(
      within(modal).getByLabelText('Endereço de e-mail'),
      'cobranca@atlas.exemplo.com.br',
    )
    await user.click(within(modal).getByRole('button', { name: 'Continuar' }))
    await autorizar(user)
    const item = (await within(lista()).findByText('cobranca@atlas.exemplo.com.br')).closest('li')!
    expect(within(item).getByText('Portabilidade em andamento')).toBeInTheDocument()
    expect(within(item).getByText(/Ainda não pode ser usada para cobrar/)).toBeInTheDocument()
    expect(within(item).queryByRole('button', { name: /^Copiar/ })).not.toBeInTheDocument()
    expect(
      within(item).getByRole('button', { name: /^Cancelar portabilidade/ }),
    ).toBeInTheDocument()
  })

  it('H6.6-e no limite de 20 chaves, cadastrar fica indisponível com a explicação', () => {
    for (let i = 0; i < LIMITE_CHAVES_PJ - 3; i++)
      addChave(atlas.id, { tipo: 'aleatoria', valor: crypto.randomUUID() })
    render(<App />)
    const cadastrar = screen.getByRole('button', { name: 'Cadastrar chave' })
    expect(cadastrar).toBeDisabled()
    expect(cadastrar).toHaveAccessibleDescription(/limite de 20 chaves/)
    expect(screen.getByRole('button', { name: 'Trazer de outro banco' })).toBeDisabled()
  })

  it('H6.6-g sem nenhuma chave mostra o estado vazio e o botão de cadastrar', async () => {
    for (const c of readPix(atlas.id)?.chaves ?? []) removeChave(atlas.id, c.id)
    const { container } = render(<App />)
    expect(screen.getByText('Você ainda não tem chave Pix')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cadastrar a primeira chave' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.6-b celular colado com +55 ganha a máscara certa', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Cadastrar chave' }))
    const modal = screen.getByRole('dialog', { name: 'Cadastrar chave Pix' })
    await user.click(within(modal).getByRole('radio', { name: 'Celular' }))
    await user.click(within(modal).getByLabelText('Número de celular'))
    await user.paste('+55 (11) 91234-5678')
    expect(within(modal).getByLabelText('Número de celular')).toHaveValue('(11) 91234-5678')
  })

  it('H6.6-b confere de novo depois do token: chave que surgiu em outra aba não duplica', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Cadastrar chave' }))
    const modal = screen.getByRole('dialog', { name: 'Cadastrar chave Pix' })
    await user.type(
      within(modal).getByLabelText('Endereço de e-mail'),
      'dupla@atlas.exemplo.com.br',
    )
    await user.click(within(modal).getByRole('button', { name: 'Continuar' }))
    addChave(atlas.id, { tipo: 'email', valor: 'dupla@atlas.exemplo.com.br' })
    await autorizar(user)
    expect(await screen.findByText('Chave não cadastrada')).toBeInTheDocument()
    expect(
      readPix(atlas.id)?.chaves.filter((c) => c.valor === 'dupla@atlas.exemplo.com.br'),
    ).toHaveLength(1)
  })

  it('H6.6-f compartilhar sem o compartilhar do sistema copia a mensagem; se falhar, avisa', async () => {
    const user = userEvent.setup()
    render(<App />)
    const botao = screen.getByRole('button', { name: `Compartilhar chave CNPJ ${atlas.cnpj}` })
    await user.click(botao)
    expect(await screen.findByText('Chave copiada para compartilhar')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe(
      `Chave Pix de ${atlas.razaoSocial} (CNPJ): ${atlas.cnpj}`,
    )
    const original = navigator.clipboard.writeText
    navigator.clipboard.writeText = () => Promise.reject(new Error('bloqueado'))
    await user.click(botao)
    expect(await screen.findByText('Não foi possível compartilhar')).toBeInTheDocument()
    navigator.clipboard.writeText = original
  })

  it('token recusado mostra o erro e não cadastra', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Cadastrar chave' }))
    const modal = screen.getByRole('dialog', { name: 'Cadastrar chave Pix' })
    await user.type(
      within(modal).getByLabelText('Endereço de e-mail'),
      'recusado@atlas.exemplo.com.br',
    )
    await user.click(within(modal).getByRole('button', { name: 'Continuar' }))
    await autorizar(user, '000000')
    expect(await screen.findByText(/Token inválido/)).toBeInTheDocument()
    expect(readPix(atlas.id)?.chaves).toHaveLength(3)
  })
})
