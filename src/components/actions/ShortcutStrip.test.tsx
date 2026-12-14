// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Download, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { ShortcutStrip, type Shortcut } from './ShortcutStrip'

const area = (nome: string): Shortcut[] => [
  { id: `${nome}-a`, label: `${nome} A`, icon: Download, to: `/banco/${nome}/a` },
  { id: `${nome}-b`, label: `${nome} B`, icon: Trash2, to: `/banco/${nome}/b` },
]

/** Mesma faixa, sem remontar, trocando de área (como /banco/em-breve/:area). */
function TrocaDeArea() {
  const [nome, setNome] = useState('um')
  return (
    <>
      <button type="button" onClick={() => setNome('dois')}>
        trocar
      </button>
      <ShortcutStrip label="Atalhos" items={area(nome)} storageKey={`atalhos:${nome}`} />
    </>
  )
}

describe('ShortcutStrip', () => {
  beforeEach(() => localStorage.clear())

  it('ao trocar de área, o Organizar atalhos mostra os atalhos da área nova', async () => {
    const user = userEvent.setup()
    render(
      <RouterProvider router={createMemoryRouter([{ path: '*', element: <TrocaDeArea /> }])} />,
    )
    await user.click(screen.getByRole('button', { name: 'trocar' }))
    await user.click(screen.getByRole('button', { name: 'Organizar atalhos' }))
    expect(await screen.findByRole('checkbox', { name: 'dois A' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mover dois B para baixo' })).toBeDisabled()
  })
})
