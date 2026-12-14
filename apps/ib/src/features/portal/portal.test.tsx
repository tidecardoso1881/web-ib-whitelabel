// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { salvarBloqueados } from '@/config/recursosStore'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { chooseAccount, startSession } from '@/servicos'
import { demoUser } from '@/servicos'
import { RequireSession } from '@/features/acesso/RequireSession'
import { ComingSoonArea } from './ComingSoonArea'
import { HomeProvisoria } from './HomeProvisoria'
import { PortalLayout } from './PortalLayout'
import { BrandEditor } from '@/features/vitrine/editor/BrandEditor'
import { CobrancaPage } from '@/features/cobranca/CobrancaRoutes'

const atlas = demoUser.contas[0]

function App({ start = '/banco' }: { start?: string }) {
  return (
    <MemoryRouter initialEntries={[start]}>
      <BrandProvider>
        <Routes>
          <Route path="/entrar" element={<p>Tela de login</p>} />
          <Route
            path="/banco"
            element={
              <RequireSession>
                <PortalLayout />
              </RequireSession>
            }
          >
            <Route index element={<HomeProvisoria />} />
            <Route path="cobranca" element={<CobrancaPage />} />
            <Route path="em-breve/:area" element={<ComingSoonArea />} />
          </Route>
        </Routes>
      </BrandProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount(atlas.id)
})
afterEach(() => {
  vi.unstubAllEnvs()
  sessionStorage.clear()
  localStorage.clear()
})

describe('E3 Estrutura do portal', () => {
  it('H3.1-a topo mostra saldo e dados da conta, sem violações de acessibilidade', async () => {
    const { container } = render(<App />)
    const header = screen.getByRole('banner')
    expect(await within(header).findByText('R$ 248.930,15')).toBeInTheDocument()
    expect(within(header).getByText(atlas.razaoSocial)).toBeInTheDocument()
    expect(within(header).getByText(/Conta 12345-6/)).toBeInTheDocument()
    expect(screen.getByTestId('fundo')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H3.1-b e H3.3 o olho esconde todos os valores e continua escondido ao voltar', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Ocultar valores' }))
    expect(screen.queryByText('R$ 248.930,15')).not.toBeInTheDocument()
    expect(screen.getAllByLabelText('Valor oculto').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByRole('button', { name: 'Mostrar valores' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    unmount()
    render(<App />)
    await within(screen.getByRole('banner')).findByLabelText('Valor oculto')
    expect(screen.getAllByLabelText('Valor oculto').length).toBeGreaterThanOrEqual(2)
  })

  it('H3.2 menu abre a área e destaca a área atual', async () => {
    const user = userEvent.setup()
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'Menu principal' })
    expect(within(nav).getByRole('button', { name: 'Início' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await user.click(within(nav).getByRole('button', { name: 'Cobrança' }))
    expect(screen.getByRole('heading', { name: 'Cobrança' })).toBeInTheDocument()
    expect(screen.getByText('Em construção nesta rodada')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Você está em' })).toHaveTextContent('Cobrança')
    expect(within(nav).getByRole('button', { name: 'Cobrança' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('H3.4 tema troca sem recarregar e fica guardado', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Usar tema claro' }))
    expect(screen.getByRole('button', { name: 'Usar tema escuro' })).toBeInTheDocument()
    expect(localStorage.getItem('ib-theme')).toBe('light')
  })

  it('H3.5 rodapé com pesquisa, fale conosco e dúvidas; nota mostra agradecimento', async () => {
    const user = userEvent.setup()
    render(<App />)
    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByText('Fale conosco')).toBeInTheDocument()
    await user.click(within(footer).getByRole('button', { name: 'Ficou com alguma dúvida?' }))
    expect(await screen.findByText('Qual é o limite do Pix à noite?')).toBeInTheDocument()
    await user.click(within(footer).getByRole('button', { name: 'Nota 4' }))
    expect(within(footer).getByRole('status')).toHaveTextContent('')
    const box = await screen.findByRole('dialog', { name: 'Enviar avaliação' })
    await user.type(within(box).getByLabelText('Quer contar mais? (opcional)'), 'Gostei')
    await user.click(within(box).getByRole('button', { name: 'Enviar' }))
    expect(within(footer).getByRole('status')).toHaveTextContent('Obrigado pela sua opinião')
  })

  it('menu do usuário: sair encerra a sessão', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: `Menu de ${demoUser.nome}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Encerrar sessão' }))
    await user.click(
      within(
        await screen.findByRole('alertdialog', { name: 'Deseja encerrar a sessão?' }),
      ).getByRole('button', { name: 'Encerrar sessão' }),
    )
    expect(await screen.findByText('Tela de login')).toBeInTheDocument()
    expect(sessionStorage.getItem('ib:session')).toBeNull()
  })

  it('menu do usuário: item de recurso bloqueado mostra o cadeado', async () => {
    salvarBloqueados(['conta.acessos'])
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: `Menu de ${demoUser.nome}` }))
    await screen.findByRole('menuitem', { name: 'Encerrar sessão' })
    const acessos = screen
      .getAllByRole('menuitem')
      .find((item) => item.textContent?.startsWith('Gestão de acessos'))
    expect(acessos).toHaveTextContent('Gestão de acessos (bloqueado na demonstração)')
    expect(screen.getByRole('menuitem', { name: 'Meu perfil' })).not.toHaveTextContent('bloqueado')
  })

  it.each([true, false])(
    'links do design system com modo administrador igual a %s',
    async (admin) => {
      vi.stubEnv('VITE_MODO_ADMIN', String(admin))
      const user = userEvent.setup()
      render(<App />)
      await user.click(screen.getByRole('button', { name: `Menu de ${demoUser.nome}` }))
      const menu = within(await screen.findByRole('menu'))
      for (const name of ['Recursos da demonstração', 'Componentes', 'Tokens e marca']) {
        expect(menu.queryAllByRole('menuitem', { name })).toHaveLength(admin ? 1 : 0)
      }
    },
  )

  it('Editar marca: quem já entrou volta direto ao banco, com o login a um clique', () => {
    render(
      <MemoryRouter>
        <BrandProvider>
          <BrandEditor />
        </BrandProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Voltar ao meu banco' })).toHaveAttribute(
      'href',
      '/banco',
    )
    expect(screen.getByRole('link', { name: 'Ver o login' })).toHaveAttribute('href', '/entrar')
    // Sem os três logos importados os dois seguem visíveis, mas avisam que estão bloqueados.
    expect(screen.getByRole('link', { name: 'Voltar ao meu banco' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(screen.getByRole('link', { name: 'Ver o login' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })
})
