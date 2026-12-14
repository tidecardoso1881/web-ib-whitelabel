// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '@/test/render'
import { RecursoPorRota } from './RecursoGuard'
import { PERFIS, RECURSOS, recursoDaRota } from './recursos'
import {
  CHAVE_CONFIG,
  CHAVE_PERFIL,
  aplicarPerfil,
  lerBloqueados,
  restaurarPadrao,
  salvarBloqueados,
} from './recursosStore'
import { recursoLiberado } from './useRecurso'

beforeEach(() => {
  localStorage.clear()
  vi.unstubAllEnvs()
})

describe('registro de recursos', () => {
  it('acha o recurso mais específico do endereço, inclusive rotas filhas e "em breve"', () => {
    expect(recursoDaRota('/banco')?.id).toBe('home')
    expect(recursoDaRota('/banco/pix/devolver/abc')?.id).toBe('pix.devolver')
    // O router não diferencia maiúsculas: a busca do recurso também não.
    expect(recursoDaRota('/banco/pix/AGENDADO')?.id).toBe('pix.agendado')
    expect(recursoDaRota('/banco/Pix/agendado/')?.id).toBe('pix.agendado')
    expect(recursoDaRota('/banco/pix/pagar?modo=chave')?.id).toBe('pix.pagar')
    expect(recursoDaRota('/banco/aprovacoes/fila')?.id).toBe('aprovacoes')
    expect(recursoDaRota('/banco/em-breve/cartoes')?.id).toBe('cartoes')
    expect(recursoDaRota('/banco/admin/recursos')).toBeUndefined()
    expect(recursoDaRota('/banco/comprovante/1')).toBeUndefined()
  })

  it('ids únicos e todo pai existe', () => {
    const ids = RECURSOS.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const r of RECURSOS) if (r.pai) expect(ids).toContain(r.pai)
  })
})

describe('perfis e decisão', () => {
  it('P00b-a: o padrão é completo e nada fica bloqueado', () => {
    expect(lerBloqueados()).toEqual([])
    for (const r of RECURSOS) expect(recursoLiberado(r.id)).toBe(true)
  })

  it('perfil do localStorage vence o do build; inválido é ignorado', () => {
    vi.stubEnv('VITE_PERFIL_RECURSOS', 'comercial')
    expect(lerBloqueados()).toEqual(PERFIS.comercial)
    localStorage.setItem(CHAVE_PERFIL, 'completo')
    expect(lerBloqueados()).toEqual([])
    localStorage.setItem(CHAVE_PERFIL, 'qualquer')
    expect(lerBloqueados()).toEqual(PERFIS.comercial)
  })

  it('configuração salva vence o perfil; ids desconhecidos e lixo são ignorados', () => {
    localStorage.setItem(CHAVE_PERFIL, 'comercial')
    localStorage.setItem(CHAVE_CONFIG, JSON.stringify({ versao: 1, bloqueados: ['pix', 'nada'] }))
    expect(lerBloqueados()).toEqual(['pix'])
    localStorage.setItem(CHAVE_CONFIG, '{lixo')
    expect(lerBloqueados()).toEqual(PERFIS.comercial)
  })

  it('o pai bloqueado bloqueia os filhos', () => {
    expect(recursoLiberado('pix.pagar', ['pix'])).toBe(false)
    expect(recursoLiberado('pix.pagar', ['pix.agendado'])).toBe(true)
    expect(recursoLiberado('home', ['pix'])).toBe(true)
  })

  it('aplicar perfil, salvar e restaurar padrão', () => {
    aplicarPerfil('comercial')
    expect([...lerBloqueados()].sort()).toEqual([...PERFIS.comercial].sort())
    salvarBloqueados(['aprovacoes'])
    expect(lerBloqueados()).toEqual(['aprovacoes'])
    restaurarPadrao()
    expect(lerBloqueados()).toEqual([])
  })
})

function tela(caminho: string) {
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <Routes>
        <Route element={<RecursoPorRota />}>
          <Route path="/banco/*" element={<p>Página de verdade</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('RecursoPorRota', () => {
  it('liberado: mostra a página, sem cartão de bloqueio', () => {
    tela('/banco/aprovacoes')
    expect(screen.getByText('Página de verdade')).toBeInTheDocument()
    expect(screen.queryByText('Disponível na versão completa')).not.toBeInTheDocument()
  })

  it('P00b-c/e: bloqueado (inclusive filho pela URL) mostra o cartão e deixa a página inerte', async () => {
    salvarBloqueados(['aprovacoes'])
    const { container } = tela('/banco/aprovacoes/fila')
    expect(screen.getByRole('heading', { name: 'Disponível na versão completa' })).toHaveFocus()
    expect(screen.getByRole('heading', { level: 1, name: 'Aprovações' })).toBeInTheDocument()
    const pagina = container.querySelector('[data-recurso-bloqueado]')!
    expect(pagina).toHaveAttribute('inert')
    expect(pagina).toHaveAttribute('aria-hidden', 'true')
    expect(await axeViolations(container)).toEqual([])
  })

  it('P09: o detalhe do cartão bloqueia sozinho, sem bloquear a visão da empresa', () => {
    salvarBloqueados(['cartoes.cartao'])
    const lista = tela('/banco/cartoes')
    expect(screen.getByText('Página de verdade')).toBeInTheDocument()
    expect(screen.queryByText('Disponível na versão completa')).not.toBeInTheDocument()
    lista.unmount()
    tela('/banco/cartoes/cartao/cartao-1')
    expect(
      screen.getByRole('heading', { name: 'Disponível na versão completa' }),
    ).toBeInTheDocument()
  })

  it('P00b-d: "Quero o meu banco" pede a abertura do contato', async () => {
    salvarBloqueados(['aprovacoes'])
    const abrir = vi.fn()
    window.addEventListener('ib:abrir-contato', abrir)
    tela('/banco/aprovacoes')
    await userEvent.click(screen.getByRole('button', { name: 'Quero o meu banco' }))
    expect(abrir).toHaveBeenCalledTimes(1)
    window.removeEventListener('ib:abrir-contato', abrir)
  })
})
