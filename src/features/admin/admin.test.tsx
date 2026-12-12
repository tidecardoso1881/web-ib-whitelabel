// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { lerBloqueados } from '@/config/recursosStore'
import { AdminRecursosRoute } from './AdminRecursosRoute'

beforeEach(() => {
  localStorage.clear()
  vi.unstubAllEnvs()
})

function abrir() {
  return render(
    <MemoryRouter initialEntries={['/banco/admin/recursos']}>
      <Routes>
        <Route path="/banco" element={<p>Início do banco</p>} />
        <Route path="/banco/admin/recursos" element={<AdminRecursosRoute />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Administração de recursos', () => {
  it('P00b-h sem o modo administrador, a página volta para a Início', () => {
    abrir()
    expect(screen.getByText('Início do banco')).toBeInTheDocument()
  })

  it('com o modo administrador, lista os recursos e bloqueia um filho junto com o pai', async () => {
    vi.stubEnv('VITE_MODO_ADMIN', 'true')
    abrir()
    expect(screen.getByRole('heading', { name: 'Recursos da demonstração' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/25 de 25 liberados/)
    await userEvent.click(screen.getByRole('switch', { name: 'Pix' }))
    expect(lerBloqueados()).toEqual(['pix'])
    expect(screen.getByRole('switch', { name: 'Pagar com Pix' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent(/17 de 25 liberados/)
  })
})
