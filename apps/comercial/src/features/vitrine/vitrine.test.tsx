// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import axe from 'axe-core'
import { axeViolations, renderWithBrand } from '@ib/ui/test/render'
import { CHAVE_SESSAO } from '@ib/contratos/sessao'
import { parseBrand } from '@ib/tema'
import { isSafeSvgDataUrl } from './editor/svgSafety'
import { BrandEditor } from './editor/BrandEditor'
import { importarLogos, importarTodasAsImagens } from '@/test/imagensDeTeste'
import { LandingPage } from './LandingPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/montar" element={<BrandEditor />} />
    </Routes>
  )
}

// O jsdom não tem Blob.stream, usado na compressão do link; a ida e volta do código é testada
// em share.test.ts (ambiente node). Aqui o foco é a página aplicar a marca vinda do link.
const linkBrand = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('@ib/tema', async (orig) => ({
  ...(await orig<typeof import('@ib/tema')>()),
  decodeBrand: async () => linkBrand.current,
}))

const svg = (body: string) =>
  `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`)}`

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

describe('E1 Monte seu banco', () => {
  it('H1.1-a frase e botão, sem violações de acessibilidade', async () => {
    const { container } = renderWithBrand(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: /monte o internet banking/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Monte seu banco' })).toHaveAttribute('href', '/montar')
    expect(await axeViolations(container)).toEqual([])
  })

  it('H1.1-b o botão abre o editor em preto, cinza e branco, sem lista de marcas, nome ou slogan', async () => {
    renderWithBrand(<App />)
    await userEvent.click(screen.getByRole('link', { name: 'Monte seu banco' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Monte seu banco' })).toBeInTheDocument()
    expect(screen.getByText('#B5B5B5')).toBeInTheDocument()
    expect(screen.queryByLabelText('Marca pronta')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Slogan')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Pré-visualização' })).toHaveTextContent(
      'Logo do seu banco',
    )
    expect(screen.getByRole('region', { name: 'Pré-visualização' })).not.toHaveTextContent(
      'Seu banco',
    )
  })

  it('H1.2-e SVG com código embutido é recusado; imagem comum passa', () => {
    expect(isSafeSvgDataUrl(svg('<circle r="4"/>'))).toBe(true)
    expect(isSafeSvgDataUrl(svg('<script>alert(1)</script>'))).toBe(false)
    expect(isSafeSvgDataUrl(svg('<rect onload="x()"/>'))).toBe(false)
    expect(isSafeSvgDataUrl(svg('<image href="https://evil.example/x.png"/>'))).toBe(false)
    expect(isSafeSvgDataUrl('data:image/png;base64,AAAA')).toBe(true)
  })

  it('inverter cores troca a cor inicial pela final', async () => {
    renderWithBrand(<BrandEditor />)
    const inicio = screen.getByLabelText('Cor inicial') as HTMLInputElement
    const fim = screen.getByLabelText('Cor final') as HTMLInputElement
    const [a, b] = [inicio.value, fim.value]
    await userEvent.click(screen.getByRole('button', { name: 'Inverter cores' }))
    expect((screen.getByLabelText('Cor inicial') as HTMLInputElement).value).toBe(b)
    expect((screen.getByLabelText('Cor final') as HTMLInputElement).value).toBe(a)
  })

  it('fundo sólido igual à cor da marca: alerta e sugestões; cor do texto em tons claros', async () => {
    renderWithBrand(<BrandEditor />)
    await userEvent.click(screen.getByLabelText('Cor sólida'))
    expect(screen.getByText('Sugestões que combinam com as suas cores')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Texto branco' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(screen.getByLabelText('Claro'))
    expect(screen.queryByRole('group', { name: 'Cor do texto' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByLabelText('Escuro'))
    fireEvent.input(screen.getByLabelText('Cor do fundo'), { target: { value: '#b5b5b5' } })
    expect(await screen.findByRole('alert')).toHaveTextContent('muito parecido')
    await userEvent.click(screen.getByRole('button', { name: 'Corrigir com uma cor que combine' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('degradê: paleta de sugestões aplica na cor escolhida', async () => {
    renderWithBrand(<BrandEditor />)
    const final = screen.getByLabelText('Cor final') as HTMLInputElement
    await userEvent.click(screen.getByRole('button', { name: 'Cor final', pressed: false }))
    const chip = within(
      screen.getByRole('group', { name: 'Aplicar a sugestão em' }).parentElement!,
    ).getAllByRole('button', { name: /^Usar .* em cor final$/ })[0]
    await userEvent.click(chip)
    expect(final.value).not.toBe('')
    expect((screen.getByLabelText('Cor final') as HTMLInputElement).value.toUpperCase()).toBe(
      chip.getAttribute('title'),
    )
  })

  it('sugerir cores sem logo avisa que falta o logo', async () => {
    renderWithBrand(<BrandEditor />)
    await userEvent.click(screen.getByRole('button', { name: 'Sugerir cores' }))
    expect(await screen.findByText('Nenhum logo carregado')).toBeInTheDocument()
  })

  it('H1.3-d resetar volta ao preto, cinza e branco', async () => {
    renderWithBrand(<BrandEditor />)
    expect(screen.queryByRole('button', { name: 'Compartilhar' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByLabelText('Diamante'))
    await userEvent.click(screen.getByLabelText('Montserrat'))
    expect(screen.getByLabelText('Diamante')).toBeChecked()
    expect(screen.getByLabelText('Montserrat')).toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: 'Resetar' }))
    expect(screen.getByLabelText('Linear')).toBeChecked()
    expect(screen.getByLabelText('Roboto')).toBeChecked()
    expect(screen.getByText('#B5B5B5')).toBeInTheDocument()
  })

  it('H1.4-a o layout de login escolhido aparece na pré-visualização', async () => {
    renderWithBrand(<BrandEditor />)
    await userEvent.click(screen.getByRole('button', { name: 'Imagem à direita' }))
    expect(screen.getByRole('button', { name: 'Imagem à direita' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('H1.5-b o link compartilhado reabre a mesma marca', async () => {
    const shared = parseBrand({
      name: 'Banco do Link',
      colors: { primary: '#C0392B' },
      login: { layout: 'background-card' },
    })!
    linkBrand.current = shared
    window.history.replaceState(null, '', '/montar#marca=codigo')
    renderWithBrand(<BrandEditor />)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Imagem de fundo e cartão' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )
    expect(window.location.hash).toBe('')
    window.history.replaceState(null, '', '/')
  })

  it('H1.6-a "Ver meu banco" leva ao login e H1.6-c a marca fica salva', async () => {
    renderWithBrand(<App />)
    await userEvent.click(screen.getByRole('link', { name: 'Monte seu banco' }))
    await userEvent.click(screen.getByRole('button', { name: 'Imagem de fundo e cartão' }))
    await importarTodasAsImagens(userEvent.setup())
    expect(screen.getByRole('link', { name: /ver meu banco/i })).toHaveAttribute('href', '/entrar')
    await waitFor(() => expect(JSON.stringify(localStorage)).toContain('background-card'))
  })

  it('P20-a sem as quatro imagens "Ver meu banco" não navega, diz o que falta e leva ao grupo Importar logo', async () => {
    const user = userEvent.setup()
    renderWithBrand(<App />)
    await user.click(screen.getByRole('link', { name: 'Monte seu banco' }))
    const seguir = screen.getByRole('link', { name: /ver meu banco/i })
    expect(seguir).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('Faltam 4 imagens')).toBeInTheDocument()
    expect(fireEvent.click(seguir)).toBe(false)
    expect(screen.getByRole('heading', { level: 1, name: 'Monte seu banco' })).toBeInTheDocument()
    expect(
      await screen.findByText(
        'Para seguir, importe: logo normal, logo negativo, símbolo e imagem do login',
      ),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Enviar logo normal')).toHaveFocus()
    // Enter no botão (focado) também não navega.
    seguir.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('heading', { name: 'Monte seu banco' })).toBeInTheDocument()
  })

  it('P20-a o aviso lista só as imagens que ainda faltam', async () => {
    const user = userEvent.setup()
    renderWithBrand(<App />)
    await user.click(screen.getByRole('link', { name: 'Monte seu banco' }))
    await importarLogos(user, ['normal', 'símbolo'])
    expect(await screen.findByText('Faltam 2 imagens')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: /ver meu banco/i }))
    expect(
      await screen.findByText('Para seguir, importe: logo negativo e imagem do login'),
    ).toBeInTheDocument()
  })

  it('P20b-a só faltando a imagem do login, avisa "imagem do login" e leva ao grupo Importar imagem', async () => {
    const user = userEvent.setup()
    renderWithBrand(<App />)
    await user.click(screen.getByRole('link', { name: 'Monte seu banco' }))
    await importarLogos(user)
    expect(await screen.findByText('Falta 1 imagem')).toBeInTheDocument()
    expect(screen.getByText(/obrigatória/)).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: /ver meu banco/i }))
    expect(await screen.findByText('Para seguir, importe: imagem do login')).toBeInTheDocument()
    expect(screen.getByLabelText('Enviar imagem do login')).toHaveFocus()
    expect(screen.getByRole('heading', { name: 'Monte seu banco' })).toBeInTheDocument()
  })

  it('P20-b com as quatro imagens o botão volta ao normal e segue para o login', async () => {
    const user = userEvent.setup()
    renderWithBrand(<App />)
    await user.click(screen.getByRole('link', { name: 'Monte seu banco' }))
    await importarTodasAsImagens(user)
    const seguir = await screen.findByRole('link', { name: /ver meu banco/i })
    expect(seguir).not.toHaveAttribute('aria-disabled')
    expect(screen.queryByText(/Falta/)).not.toBeInTheDocument()
    expect(seguir).toHaveAttribute('href', '/entrar')
  })

  it('P20-c "Remover os logos" volta a bloquear o botão', async () => {
    const user = userEvent.setup()
    renderWithBrand(<App />)
    await user.click(screen.getByRole('link', { name: 'Monte seu banco' }))
    await importarTodasAsImagens(user)
    await waitFor(() =>
      expect(screen.getByRole('link', { name: /ver meu banco/i })).not.toHaveAttribute(
        'aria-disabled',
      ),
    )
    await user.click(screen.getByRole('button', { name: 'Remover os logos' }))
    expect(await screen.findByText('Faltam 3 imagens')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ver meu banco/i })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('tema só Escuro e Claro; painel em cores fixas e só as prévias com a marca', () => {
    const { container } = renderWithBrand(<BrandEditor />)
    expect(screen.getByLabelText('Escuro')).toBeInTheDocument()
    expect(screen.getByLabelText('Claro')).toBeInTheDocument()
    expect(screen.queryByLabelText('Sistema')).not.toBeInTheDocument()
    expect(container.firstElementChild).toHaveClass('ib-tool')
    const preview = screen.getByRole('region', { name: 'Pré-visualização' })
    expect(preview.querySelectorAll('.ib-brand')).toHaveLength(2)
    expect(
      screen.getByRole('complementary', { name: 'Personalizar marca' }).closest('.ib-brand'),
    ).toBeNull()
  })

  it('abre o portal em um frame e troca a visão do login', async () => {
    renderWithBrand(<BrandEditor />)
    const preview = screen.getByRole('region', { name: 'Pré-visualização' })
    expect(within(preview).getByTitle('Prévia do portal')).toHaveAttribute('src', '/previa/portal')
    const card = within(preview).getByRole('button', { name: 'Imagem de fundo e cartão' })
    await userEvent.click(card)
    expect(card).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText(/Transparência do cartão/)).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Login' })).not.toBeInTheDocument()
    expect(
      within(preview).getByRole('img', { name: 'Prévia da tela de login' }),
    ).toBeInTheDocument()
  })

  it('fundo: sem imagem, cor sólida mostra uma cor e degradê mostra início, fim e direção', async () => {
    renderWithBrand(<BrandEditor />)
    expect(screen.queryByLabelText('Imagem')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Cor inicial')).toBeInTheDocument()
    expect(screen.getByLabelText('Cor final')).toBeInTheDocument()
    expect(screen.getByLabelText(/Direção/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Repetido')).not.toBeInTheDocument()
    const inicio = screen.getByRole('slider', { name: 'Início da transição' })
    inicio.focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(inicio).toHaveAttribute('aria-valuenow', '10')
    await userEvent.click(screen.getByLabelText('Malha'))
    expect(screen.getByLabelText('Ponto 4')).toBeInTheDocument()
    await userEvent.click(screen.getByLabelText('Cor sólida'))
    expect(screen.getByLabelText('Cor do fundo')).toBeInTheDocument()
    expect(screen.queryByLabelText('Cor inicial')).not.toBeInTheDocument()
  })

  it('ver só o fundo esconde o conteúdo da prévia de login', async () => {
    renderWithBrand(<BrandEditor />)
    await userEvent.click(screen.getByRole('button', { name: 'Ver só o fundo' }))
    expect(screen.queryByText('Acesse sua conta')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar o conteúdo' }))
    expect(screen.getByText('Acesse sua conta')).toBeInTheDocument()
  })

  it('tema claro: fundo sempre branco, sem escolha de fundo; login sempre branco', async () => {
    renderWithBrand(<BrandEditor />)
    await userEvent.click(screen.getByLabelText('Claro'))
    expect(screen.getByText(/No tema claro o fundo é sempre branco/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Cor inicial')).not.toBeInTheDocument()
    const preview = screen.getByRole('region', { name: 'Pré-visualização' })
    expect(preview.querySelector('.ib-brand-light')).not.toBeNull()
  })

  it('editor sem violações de acessibilidade', async () => {
    const { container } = renderWithBrand(<BrandEditor />)
    // O jsdom não carrega o documento da prévia. O Playwright cobre essa composição no navegador.
    const resultado = await axe.run(container, {
      iframes: false,
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(resultado.violations.map(({ id }) => id)).toEqual([])
  })

  it('Editar marca: quem já entrou volta direto ao banco, com o login a um clique', () => {
    sessionStorage.setItem(
      CHAVE_SESSAO,
      JSON.stringify({ userId: 'visitante', accountId: 'conta', startedAt: 1 }),
    )
    renderWithBrand(<BrandEditor />)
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
