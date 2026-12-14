// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Download, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { axeViolations } from '@ib/ui/test/render'
import { Button } from './Button'
import { IconButton } from './IconButton'
import { ShortcutTile } from './ShortcutTile'
import { ToggleButton } from './ToggleButton'

/**
 * Propriedades de CSS que animam no elemento (`transition-[a,b]`). Texto e fundo não podem estar
 * aí: o degradê do hover é imagem de fundo e não anima, e fundo e texto animando em tempos
 * diferentes deixam um quadro com contraste baixo (o axe mede esse quadro, de vez em quando).
 */
function propriedadesAnimadas(elemento: HTMLElement) {
  return /(?:^|\s)transition-\[([^\]]+)\]/.exec(elemento.className)?.[1].split(',') ?? []
}

function semAnimarCorNemFundo(elemento: HTMLElement, contexto: string) {
  const animadas = propriedadesAnimadas(elemento)
  expect(animadas, contexto).not.toContain('color')
  expect(animadas, contexto).not.toContain('background-color')
  expect(animadas, contexto).toContain('box-shadow')
}

describe('Button', () => {
  it('é um botão comum que não envia formulário sem querer', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Continuar</Button>)
    const b = screen.getByRole('button', { name: 'Continuar' })
    expect(b).toHaveAttribute('type', 'button')
    await userEvent.click(b)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('não anima a cor do texto nem o fundo: texto e fundo trocam juntos, com contraste em todo quadro', () => {
    // O degradê do hover não anima; se o texto animasse, ficaria claro sobre fundo claro por um instante.
    for (const variant of ['primary', 'secondary', 'ghost'] as const) {
      render(<Button variant={variant}>{variant}</Button>)
      semAnimarCorNemFundo(screen.getByRole('button', { name: variant }), variant)
    }
  })

  it('carregando: mostra o texto de espera e ignora cliques', async () => {
    const onClick = vi.fn()
    render(
      <Button loading loadingText="Enviando…" onClick={onClick}>
        Enviar
      </Button>,
    )
    const b = screen.getByRole('button', { name: 'Enviando…' })
    expect(b).toHaveAttribute('aria-busy', 'true')
    expect(b).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(b)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('tamanho e espaçamento vêm das props, sem classes brigando', () => {
    render(
      <>
        <Button>Sem ícone</Button>
        <Button icon={Download}>Com ícone</Button>
        <Button size="sm">Pequeno</Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Sem ícone' })).toHaveClass('h-control-md', 'px-10')
    expect(screen.getByRole('button', { name: 'Com ícone' })).toHaveClass('px-8')
    expect(screen.getByRole('button', { name: 'Com ícone' })).not.toHaveClass('px-10')
    expect(screen.getByRole('button', { name: 'Pequeno' })).toHaveClass('h-control-sm', 'px-3')
  })

  it('carregando num formulário não envia de novo', async () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault())
    render(
      <form onSubmit={(e) => onSubmit(e.nativeEvent)}>
        <Button type="submit" loading>
          Enviar
        </Button>
      </form>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('IconButton', () => {
  it('tem nome para leitor de tela e não é lido duas vezes', async () => {
    const { container } = render(<IconButton icon={Trash2} label="Excluir" variant="plain" />)
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('não anima a cor do texto nem o fundo (mesma regra do Button)', () => {
    for (const variant of ['outline', 'round', 'plain'] as const) {
      render(<IconButton icon={Trash2} label={variant} variant={variant} />)
      semAnimarCorNemFundo(screen.getByRole('button', { name: variant }), variant)
    }
  })
})

describe('ToggleButton', () => {
  it('informa ligado e desligado', async () => {
    function Harness() {
      const [on, setOn] = useState(false)
      return (
        <ToggleButton pressed={on} onPressedChange={setOn}>
          Só pendentes
        </ToggleButton>
      )
    }
    render(<Harness />)
    const b = screen.getByRole('button', { name: 'Só pendentes' })
    expect(b).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(b)
    expect(b).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('ShortcutTile', () => {
  it('só informa "escolhido" quando funciona como seleção', () => {
    render(
      <>
        <ShortcutTile icon={Download}>Simples</ShortcutTile>
        <ShortcutTile icon={Download} selected>
          Escolhido
        </ShortcutTile>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Simples' })).not.toHaveAttribute('aria-pressed')
    expect(screen.getByRole('button', { name: 'Escolhido' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('não anima a cor do texto nem o fundo (mesma regra do Button)', () => {
    render(
      <>
        <ShortcutTile icon={Download}>surface</ShortcutTile>
        <ShortcutTile icon={Download} tone="raised">
          raised
        </ShortcutTile>
        <ShortcutTile icon={Download} selected>
          selecionado
        </ShortcutTile>
      </>,
    )
    for (const nome of ['surface', 'raised', 'selecionado']) {
      semAnimarCorNemFundo(screen.getByRole('button', { name: nome }), nome)
    }
  })
})

describe('ShortcutTile bloqueado', () => {
  it('mantém o aviso de bloqueio quando o atalho tem aria-label próprio', () => {
    render(
      <ShortcutTile icon={Download} locked aria-label="Aprovações, 15 pendentes">
        Aprovações
      </ShortcutTile>,
    )
    expect(
      screen.getByRole('button', {
        name: 'Aprovações, 15 pendentes (bloqueado na demonstração)',
      }),
    ).toBeInTheDocument()
  })
})
