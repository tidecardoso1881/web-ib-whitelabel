// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { chooseAccount, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { readPix, removeChave, resetPix, type PixCobranca } from '@/demo/pix'
import { parseBrCode } from '../lib/brcode'
import { pixRoutes } from '../PixRoutes'
import {
  descricaoMax,
  maskValor,
  nomeDoArquivo,
  parseValor,
  situacaoDaCobranca,
  tipoDaCobranca,
} from './cobranca'

vi.mock('qrcode', async (orig) => {
  // jsdom não desenha em canvas: a imagem baixada vira um PNG falso.
  const real = (await orig()) as { default: Record<string, unknown> }
  return { default: { ...real.default, toDataURL: vi.fn(async () => 'data:image/png;base64,AA') } }
})

const atlas = demoUser.contas[0]

function App({ start = '/banco/pix/cobrar' }: { start?: string }) {
  const router = createMemoryRouter(
    [{ path: '/banco', children: [pixRoutes, { path: '*', element: <p>Outra área</p> }] }],
    { initialEntries: [start] },
  )
  return (
    <BrandProvider>
      <RouterProvider router={router} />
    </BrandProvider>
  )
}

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount(atlas.id)
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  resetPix(atlas.id)
})

const campo = (nome: string) => screen.getByRole('textbox', { name: nome })

describe('E6 Pix · H6.5 Cobrar com QR Code · regras', () => {
  it('máscara do valor em centavos e leitura de volta', () => {
    expect(maskValor('125050')).toBe('1.250,50')
    expect(maskValor('5')).toBe('0,05')
    expect(maskValor('abc')).toBe('')
    expect(parseValor('1.250,50')).toBe(1250.5)
    expect(parseValor('')).toBeNull()
  })

  it('descrição cabe no código com a chave escolhida', () => {
    const curta = {
      id: 'x',
      tipo: 'cnpj',
      valor: '11.222.333/0001-81',
      criadaEm: '',
      status: 'ativa',
    } as const
    expect(descricaoMax(curta)).toBe(59)
    expect(descricaoMax(undefined)).toBe(72)
  })

  it('situação: dinâmico em aberto vence em 24 horas; estático não vence', () => {
    const base: PixCobranca = {
      id: 'q',
      valor: 10,
      txid: 'COB1',
      payload: '',
      criadaEm: '2026-12-01T10:00:00.000Z',
      status: 'aberta',
    }
    expect(tipoDaCobranca(base)).toBe('dinamico')
    expect(situacaoDaCobranca(base, new Date('2026-12-01T20:00:00Z'))).toBe('aberta')
    expect(situacaoDaCobranca(base, new Date('2026-12-02T10:00:01Z'))).toBe('expirada')
    expect(situacaoDaCobranca({ ...base, status: 'paga' }, new Date('2027-01-01'))).toBe('paga')
    const estatico = { ...base, txid: '***' }
    expect(tipoDaCobranca(estatico)).toBe('estatico')
    expect(situacaoDaCobranca(estatico, new Date('2027-01-01'))).toBe('aberta')
    expect(nomeDoArquivo(base)).toBe('qr-code-pix-COB1.png')
  })
})

describe('E6 Pix · H6.5 Cobrar com QR Code · tela', () => {
  it('H6.5-a gera QR Code estático sem valor, com imagem, "Sem valor definido" e copia e cola', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Cobrar com QR Code' }),
    ).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
    await user.type(campo('Descrição'), 'Pedido 77')
    await user.click(screen.getByRole('button', { name: 'Gerar QR Code' }))
    const resultado = screen.getByRole('region', { name: 'QR Code gerado' })
    expect(
      within(resultado).getByRole('img', { name: 'QR Code da cobrança Pix' }),
    ).toBeInTheDocument()
    expect(within(resultado).getByText('Sem valor definido')).toBeInTheDocument()
    const codigo = within(resultado).getByRole('textbox', { name: 'Código copia e cola' })
    const lido = parseBrCode((codigo as HTMLTextAreaElement).value)
    expect(lido).toMatchObject({ valor: null, txid: '***', descricao: 'Pedido 77' })
    expect(lido?.nome).toMatch(/^Atlas/)
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.5-a dinâmico exige valor e gera com valor e identificador', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('radio', { name: /Dinâmico/ }))
    await user.click(screen.getByRole('button', { name: 'Gerar QR Code' }))
    expect(screen.getByText(/Informe o valor/)).toBeInTheDocument()
    await user.type(campo('Valor'), '125050')
    expect(campo('Valor')).toHaveValue('1.250,50')
    await user.click(screen.getByRole('button', { name: 'Gerar QR Code' }))
    const resultado = screen.getByRole('region', { name: 'QR Code gerado' })
    expect(within(resultado).getByText('R$ 1.250,50')).toBeInTheDocument()
    expect(within(resultado).getByText(/Válido até/)).toBeInTheDocument()
    const lido = parseBrCode(
      (
        within(resultado).getByRole('textbox', {
          name: 'Código copia e cola',
        }) as HTMLTextAreaElement
      ).value,
    )
    expect(lido?.valor).toBe(1250.5)
    expect(lido?.txid).toMatch(/^COB/)
    expect(readPix(atlas.id)?.cobrancas[0].valor).toBe(1250.5)
  })

  it('H6.5-a descrição sai sem acento e o cartão mantém a chave usada', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(campo('Descrição'), 'Café nº 5')
    await user.click(screen.getByRole('button', { name: 'Gerar QR Code' }))
    const resultado = screen.getByRole('region', { name: 'QR Code gerado' })
    expect(within(resultado).getByText('Cafe n 5')).toBeInTheDocument()
    expect(readPix(atlas.id)?.cobrancas[0].descricao).toBe('Cafe n 5')
    expect(within(resultado).getByText(/^CNPJ · /)).toBeInTheDocument()
  })

  it('H6.5-b copiar mostra "Código copiado" e baixar gera a imagem', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Gerar QR Code' }))
    await user.click(screen.getByRole('button', { name: 'Copiar código' }))
    expect(await screen.findByText('Código copiado')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe(readPix(atlas.id)?.cobrancas[0].payload)
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await user.click(screen.getByRole('button', { name: 'Baixar imagem' }))
    expect(click).toHaveBeenCalled()
    click.mockRestore()
  })

  it('H6.5-c sem chave ativa mostra o aviso e o caminho para Minhas chaves', async () => {
    for (const c of readPix(atlas.id)!.chaves) removeChave(atlas.id, c.id)
    const { container } = render(<App />)
    expect(screen.getByText('Você ainda não tem chave Pix ativa para cobrar')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Gerar QR Code' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cadastrar chave em Minhas chaves' })).toHaveAttribute(
      'href',
      '/banco/pix/chaves',
    )
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.5-d lista últimos QR Codes com situação e reabre o QR Code', async () => {
    const user = userEvent.setup()
    render(<App />)
    const tabela = screen.getByRole('table', { name: 'Últimos QR Codes' })
    for (const s of ['Aberta', 'Paga', 'Expirada'])
      expect(within(tabela).getAllByText(s).length).toBeGreaterThan(0)
    expect(within(tabela).getByText('Sem valor definido')).toBeInTheDocument()
    await user.click(
      within(tabela).getAllByRole('button', { name: /Abrir QR Code "Mensalidade"/ })[0],
    )
    const janela = screen.getByRole('dialog', { name: 'QR Code da cobrança' })
    expect(within(janela).getByRole('img', { name: 'QR Code da cobrança Pix' })).toBeInTheDocument()
    expect(within(janela).getByText('Mensalidade')).toBeInTheDocument()
  })
})
