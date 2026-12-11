// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { menuIcons } from './icons/menuIcons'
import { Spinner } from './Spinner'

describe('Spinner', () => {
  it('tem rótulo para leitor de tela e gira devagar quando o sistema pede menos movimento', () => {
    render(<Spinner />)
    const s = screen.getByRole('img', { name: 'Carregando' })
    expect(s).toHaveClass('motion-safe:animate-spin', 'motion-reduce:animate-spin-calm', 'size-5')
  })

  it('vira decoração quando há texto visível ao lado', () => {
    const { container } = render(<Spinner label={null} size="sm" />)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('svg')).toHaveClass('size-4')
  })
})

describe('ícones do menu', () => {
  it('tem um ícone para cada épico do menu do Figma, sem repetir', () => {
    expect(menuIcons.map((m) => m.id)).toEqual([
      'home',
      'pix',
      'transferencias',
      'cobranca',
      'extrato',
      'aprovacoes',
      'cartoes',
      'limites',
      'multicontas',
      'tarifas',
      'credito',
      'ajuda',
      'abrir-menu',
    ])
  })

  it('os ícones próprios desenham na cor do texto', () => {
    const Pix = menuIcons.find((m) => m.id === 'pix')!.Icon
    const { container } = render(<Pix aria-hidden />)
    expect(container.querySelector('svg')).toHaveAttribute('fill', 'currentColor')
    expect(container.querySelectorAll('path')).toHaveLength(4)
  })
})
