// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '@ib/ui/test/render'
import { Combobox } from './Combobox'
import { FileDrop } from './FileDrop'
import { checkFile, summary } from './fieldUtils'
import { SearchField } from './SearchField'
import type { SelectOption } from './Select'
import { TextField } from './TextField'

const opts: SelectOption[] = [
  { value: 'renato', label: 'Renato Passos' },
  { value: 'renata', label: 'Renata Lima' },
  { value: 'joao', label: 'João Araújo' },
]

describe('TextField', () => {
  it('liga nome, erro e ajuda ao campo para o leitor de tela', async () => {
    const { container } = render(
      <TextField label="CPF" error="CPF incompleto" hint="Só números" defaultValue="123" />,
    )
    const input = screen.getByRole('textbox', { name: 'CPF' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('CPF incompleto Só números')
    expect(await axeViolations(container)).toEqual([])
  })

  it('senha: o botão mostra e esconde', async () => {
    render(<TextField label="Senha" type="password" defaultValue="x" />)
    const input = screen.getByLabelText('Senha', { selector: 'input' })
    expect(input).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(input).toHaveAttribute('type', 'text')
  })
})

describe('SearchField', () => {
  it('limpa pelo botão e pelo Esc', async () => {
    function H() {
      const [v, setV] = useState('')
      return <SearchField label="Buscar" value={v} onValueChange={setV} />
    }
    render(<H />)
    const box = screen.getByRole('searchbox', { name: 'Buscar' })
    await userEvent.type(box, 'pix')
    await userEvent.click(screen.getByRole('button', { name: 'Limpar busca' }))
    expect(box).toHaveValue('')
    await userEvent.type(box, 'ted{Escape}')
    expect(box).toHaveValue('')
  })

  it('recolhida abre ao clicar na lupa', async () => {
    render(<SearchField label="Buscar no portal" value="" onValueChange={() => {}} collapsible />)
    await userEvent.click(screen.getByRole('button', { name: 'Buscar no portal' }))
    expect(screen.getByRole('searchbox', { name: 'Buscar no portal' })).toBeInTheDocument()
  })
})

describe('Combobox', () => {
  it('filtra sem acento e escolhe pelo teclado', async () => {
    function H() {
      const [v, setV] = useState('')
      return (
        <>
          <Combobox label="Pagador" options={opts} value={v} onValueChange={setV} />
          <output>{v}</output>
        </>
      )
    }
    render(<H />)
    const input = screen.getByRole('combobox', { name: 'Pagador' })
    await userEvent.type(input, 'joao')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await userEvent.keyboard('{Enter}')
    expect(input).toHaveValue('João Araújo')
    expect(screen.getByRole('status')).toHaveTextContent('joao')
  })
})

describe('MultiSelect', () => {
  it('resume a escolha', () => {
    expect(summary(opts, [], 'Selecione')).toBe('Selecione')
    expect(summary(opts, ['renata'], 'Selecione')).toBe('Renata Lima')
    expect(summary(opts, ['renata', 'joao'], 'Selecione')).toBe('2 selecionados')
    expect(summary(opts, ['renato', 'renata', 'joao'], 'Selecione')).toBe('Todos')
  })
})

describe('FileDrop', () => {
  const file = (name: string, size: number, type = '') => {
    const f = new File(['x'], name, { type })
    Object.defineProperty(f, 'size', { value: size })
    return f
  }

  it('confere tipo e tamanho', () => {
    expect(checkFile(file('remessa.REM', 10), '.rem,.txt')).toBeUndefined()
    expect(checkFile(file('foto.png', 10, 'image/png'), '.rem,.txt')).toMatch(/não aceito/)
    expect(checkFile(file('a.txt', 6 * 1024 * 1024), '.txt', 5 * 1024 * 1024)).toMatch(/maior/)
  })

  it('recusa arquivo errado e avisa', async () => {
    function H() {
      const [f, setF] = useState<File | null>(null)
      return <FileDrop label="Remessa" accept=".rem" file={f} onFileChange={setF} />
    }
    render(<H />)
    await userEvent.upload(screen.getByLabelText('Remessa'), file('foto.png', 10, 'image/png'), {
      applyAccept: false,
    })
    expect(screen.getByRole('alert')).toHaveTextContent('Tipo de arquivo não aceito')
    await userEvent.upload(screen.getByLabelText('Remessa'), file('a.rem', 2048))
    expect(screen.getByText('a.rem')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remover a.rem' })).toBeInTheDocument()
  })
})
