// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Pagador } from '@/servicos/contratos/cobranca'
import { renderWithBrand } from '@/test/render'
import { pagadorVazio } from './dadosEmissao'
import { PassoPagador } from './PassoPagador'

function pagador(id: string, nome: string, documento: string): Pagador {
  return {
    id,
    nome,
    documento,
    email: 'pagador@example.test',
    cep: '12345-678',
    endereco: 'Rua Cedro do Luar, 12',
    grupo: 'Sem grupo',
  }
}

const armazem = pagador('pagador-1', 'Armazém Lago de Cedro', '11.222.333/0001-81')
const editora = pagador('pagador-2', 'Editora Luar de Cedro', '123.456.789-09')

function passo(pagadores: Pagador[]) {
  return (
    <PassoPagador
      pagadores={pagadores}
      pagadorId=""
      onPagador={vi.fn()}
      novo={false}
      onModo={vi.fn()}
      dados={pagadorVazio}
      onDado={vi.fn()}
      salvar={false}
      onSalvar={vi.fn()}
      erros={{}}
    />
  )
}

describe('PassoPagador: busca de pagador cadastrado', () => {
  it('mostra o pagador que chega na lista depois de a pessoa já ter digitado', async () => {
    const user = userEvent.setup()
    const { rerender } = renderWithBrand(passo([armazem]))
    await user.type(screen.getByRole('combobox', { name: 'Buscar pagador' }), 'Luar de Cedro')
    expect(screen.queryByRole('option', { name: /Editora Luar de Cedro/ })).toBeNull()
    expect(screen.getByText('Nenhum pagador encontrado.')).toBeTruthy()

    // A lista nova chega com a busca aberta e o texto já digitado.
    rerender(passo([armazem, editora]))

    expect(screen.getByRole('option', { name: /Editora Luar de Cedro/ })).toBeTruthy()
    expect(screen.queryByText('Nenhum pagador encontrado.')).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Buscar pagador' })).toHaveProperty(
      'value',
      'Luar de Cedro',
    )
  })

  it('mantém a lista aberta e o texto digitado quando a lista é trocada por outra igual', async () => {
    const user = userEvent.setup()
    const { rerender } = renderWithBrand(passo([armazem, editora]))
    const busca = screen.getByRole('combobox', { name: 'Buscar pagador' })
    await user.type(busca, 'Luar')
    rerender(passo([armazem, { ...editora }]))
    expect(busca.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('option', { name: /Editora Luar de Cedro/ })).toBeTruthy()
  })
})
