// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '@/test/render'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import { chooseAccount, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { readPix, resetPix } from '@/demo/pix'
import { buildBrCode, crc16 } from '../lib/brcode'
import { readQrFromImage } from '../lib/qrImage'
import { pixRoutes } from '../PixRoutes'
import { cobrancaDoQr, lerQrPix, parseValor, textoSeguro } from './lerPayload'

vi.mock('../lib/qrImage', () => ({ readQrFromImage: vi.fn() }))
const lerImagem = vi.mocked(readQrFromImage)

const atlas = demoUser.contas[0]

const QR_LOJA = buildBrCode({
  chave: 'pix@papelaria-exemplo.com.br',
  nome: 'Papelaria Exemplo',
  cidade: 'Campinas',
  valor: 150.5,
  txid: 'PED778',
  descricao: 'Pedido 778',
})
const QR_SEM_VALOR = buildBrCode({
  chave: '+5511987654321',
  nome: 'Cafe do Bairro',
  cidade: 'Sao Paulo',
})

/** Troca um trecho e refaz o CRC, para simular um QR "bem formado" mas malicioso. */
function comCrc(semCrc: string) {
  const body = `${semCrc}6304`
  return body + crc16(body)
}

function App({ start = '/banco/pix/ler-qr' }: { start?: string }) {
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

async function senhaEToken(user: ReturnType<typeof userEvent.setup>, token = '123456') {
  const senha = await screen.findByRole('dialog', { name: 'Senha eletrônica' })
  const teclas = within(senha).getAllByRole('button', { name: /^\d ou \d$/ })
  for (let i = 0; i < 6; i++) await user.click(teclas[0])
  await user.click(within(senha).getByRole('button', { name: 'Confirmar' }))
  const tk = await screen.findByRole('dialog', { name: 'Autenticação' })
  await user.click(within(tk).getByRole('textbox', { name: 'Número 1 de 6' }))
  await user.keyboard(token)
  await user.click(within(tk).getByRole('button', { name: 'Autenticar' }))
  return tk
}

beforeEach(() => {
  startSession(demoUser.id)
  chooseAccount(atlas.id)
})
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  resetPix(atlas.id)
  lerImagem.mockReset()
})

describe('E6 Pix · H6.10 leitura segura do payload', () => {
  it('lê um BR Code válido com chave, valor, cidade e identificador', () => {
    const qr = lerQrPix(QR_LOJA)
    expect(qr).toMatchObject({
      nome: 'Papelaria Exemplo',
      cidade: 'Campinas',
      valor: 150.5,
      chave: 'pix@papelaria-exemplo.com.br',
      chaveTipo: 'email',
      txid: 'PED778',
      descricao: 'Pedido 778',
    })
    expect(lerQrPix(QR_SEM_VALOR)).toMatchObject({ valor: null, chaveTipo: 'celular' })
  })

  it('recusa o que não é Pix ou foi adulterado', () => {
    expect(lerQrPix(null)).toBeNull()
    expect(lerQrPix('https://exemplo.com.br/pagar')).toBeNull()
    expect(lerQrPix(QR_LOJA.replace('Papelaria', 'Papelarix'))).toBeNull() // CRC não bate
    expect(lerQrPix(`${QR_LOJA}${'0'.repeat(600)}`)).toBeNull() // grande demais
  })

  it('recusa valor em notação científica e chave inválida, mesmo com CRC certo', () => {
    const conta = '0014br.gov.bcb.pix0114+5511987654321'
    const base = (valor: string, contaTxt = conta) =>
      comCrc(
        `000201` +
          `26${String(contaTxt.length).padStart(2, '0')}${contaTxt}` +
          `52040000530398654${String(valor.length).padStart(2, '0')}${valor}` +
          `5802BR5905Teste6009Sao Paulo62070503***`,
      )
    expect(lerQrPix(base('10.00'))).not.toBeNull()
    expect(lerQrPix(base('1e3'))).toBeNull()
    expect(lerQrPix(base('99999999999.00'))).toBeNull()
    const ruim = '0014br.gov.bcb.pix0105abcde'
    expect(lerQrPix(base('10.00', ruim))).toBeNull()
  })

  it('recusa tamanho de campo negativo sem travar a leitura (revisão Codex)', () => {
    expect(lerQrPix(comCrc('00020126-45204000053039865802BR5901X6001Y62070503***'))).toBeNull()
    expect(lerQrPix('00020126-45204000053039865802BR5901X6001Y62070503***6304DAB4')).toBeNull()
  })

  it('celular com +55 continua celular mesmo quando os dígitos formam um CPF', () => {
    const qr = lerQrPix(buildBrCode({ chave: '+5511987654374', nome: 'Loja', cidade: 'Sao Paulo' }))
    expect(qr).toMatchObject({ chaveTipo: 'celular', chave: '(11) 98765-4374' })
  })

  it('tira caracteres invisíveis e de direção de texto do nome', () => {
    expect(textoSeguro('Loja‮\u0007 Boa\n\nVista', 25)).toBe('Loja Boa Vista')
    expect(textoSeguro('A'.repeat(40), 25)).toHaveLength(25)
  })

  it('QR dinâmico: aceita só endereço sem protocolo e nunca o abre', () => {
    const dyn = (url: string) => {
      const conta = `0014br.gov.bcb.pix25${String(url.length).padStart(2, '0')}${url}`
      return comCrc(
        `00020126${String(conta.length).padStart(2, '0')}${conta}` +
          `5204000053039865802BR5905Teste6009Sao Paulo62070503***`,
      )
    }
    expect(lerQrPix(dyn('pix.exemplo.com.br/qr/v2/abc123'))?.url).toBe(
      'pix.exemplo.com.br/qr/v2/abc123',
    )
    expect(lerQrPix(dyn('javascript:alert(1)'))).toBeNull()
  })

  it('H6.10-e lê os dois tipos que Cobrar gera: estático (txid ***) e dinâmico (txid COB...)', () => {
    const { cobrancas } = readPix(atlas.id)!
    const estatica = cobrancas.find((c) => c.txid === '***')!
    const dinamica = cobrancas.find((c) => c.txid === 'COB1201')!
    const qrE = lerQrPix(estatica.payload)!
    expect(qrE).toMatchObject({ valor: null, txid: undefined, chaveTipo: 'cnpj' })
    expect(cobrancaDoQr(qrE, cobrancas)).toBe(estatica)
    const qrD = lerQrPix(dinamica.payload)!
    expect(qrD).toMatchObject({ valor: 12_000, txid: 'COB1201', chaveTipo: 'cnpj' })
    expect(cobrancaDoQr(qrD, cobrancas)).toBe(dinamica)
  })

  it('entende o valor digitado no jeito brasileiro', () => {
    expect(parseValor('1.234,56')).toBe(1234.56)
    expect(parseValor('80,5')).toBe(80.5)
    expect(parseValor('80.50')).toBe(80.5)
    expect(parseValor('abc')).toBeNull()
    expect(parseValor('')).toBeNull()
  })
})

describe('E6 Pix · H6.10 Ler QR Code', () => {
  it('H6.10-a imagem com QR Code Pix mostra quem recebe, a cidade e o valor', async () => {
    const user = userEvent.setup()
    lerImagem.mockResolvedValue(QR_LOJA)
    const { container } = render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Ler QR Code' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
    const arquivo = new File(['x'], 'qr.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText('Imagem do QR Code'), arquivo)
    expect(await screen.findByRole('heading', { name: 'Confira o pagamento' })).toBeInTheDocument()
    expect(screen.getByText('Papelaria Exemplo')).toBeInTheDocument()
    expect(screen.getByText('Campinas')).toBeInTheDocument()
    expect(screen.getByText('R$ 150,50')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('H6.10-b imagem sem QR Pix mostra o aviso e deixa tentar outra ou colar', async () => {
    const user = userEvent.setup()
    lerImagem.mockResolvedValue('https://exemplo.com.br')
    render(<App />)
    await user.upload(
      screen.getByLabelText('Imagem do QR Code'),
      new File(['x'], 'foto.jpg', { type: 'image/jpeg' }),
    )
    expect(
      await screen.findByText('Não encontramos um QR Code Pix nesta imagem'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Imagem do QR Code')).toBeEnabled()
    await user.type(screen.getByLabelText('Código Pix (copia e cola)'), 'não é pix')
    await user.click(screen.getByRole('button', { name: 'Ler código' }))
    expect(screen.getByText('Código Pix inválido')).toBeInTheDocument()
  })

  it('H6.10-c sem câmera no navegador, a imagem e o colar continuam disponíveis', () => {
    render(<App />)
    expect(screen.getByText(/Este navegador não oferece câmera/)).toBeInTheDocument()
    expect(screen.getByLabelText('Imagem do QR Code')).toBeEnabled()
    expect(screen.getByLabelText('Código Pix (copia e cola)')).toBeEnabled()
  })

  it('H6.10-d confirma com senha e token e mostra o comprovante; token recusado deixa tentar', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByLabelText('Código Pix (copia e cola)'))
    await user.paste(QR_LOJA)
    await user.click(screen.getByRole('button', { name: 'Ler código' }))
    await user.click(await screen.findByRole('button', { name: 'Pagar' }))
    const tk = await senhaEToken(user, '000000')
    expect(within(tk).getByText(/Token inválido/)).toBeInTheDocument()
    await user.click(within(tk).getByRole('textbox', { name: 'Número 1 de 6' }))
    await user.keyboard('123456')
    await user.click(within(tk).getByRole('button', { name: 'Autenticar' }))
    const comprovante = await screen.findByRole('region', { name: 'Pix enviado' })
    expect(
      within(comprovante).getByRole('heading', { level: 2, name: 'Pix enviado' }),
    ).toBeInTheDocument()
    expect(within(comprovante).getByText('PED778')).toBeInTheDocument()
    expect(
      within(comprovante).getByRole('button', { name: 'Copiar identificador do Pix' }),
    ).toBeInTheDocument()
    const enviado = readPix(atlas.id)!.transacoes[0]
    expect(enviado).toMatchObject({ contraparte: 'Papelaria Exemplo', valor: 150.5 })
  })

  it('H6.10-d sem valor no QR Code, digito o valor; zero e acima do limite são recusados', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByLabelText('Código Pix (copia e cola)'))
    await user.paste(QR_SEM_VALOR)
    await user.click(screen.getByRole('button', { name: 'Ler código' }))
    const valor = await screen.findByLabelText('Valor')
    await user.click(screen.getByRole('button', { name: 'Pagar' }))
    expect(screen.getByText('Informe um valor maior que zero')).toBeInTheDocument()
    await user.type(valor, '99999,00')
    await user.click(screen.getByRole('button', { name: 'Pagar' }))
    expect(screen.getByText('Valor acima do limite Pix disponível')).toBeInTheDocument()
    await user.clear(valor)
    await user.type(valor, '42,90')
    await user.click(screen.getByRole('button', { name: 'Pagar' }))
    await senhaEToken(user)
    const recibo = await screen.findByRole('region', { name: 'Pix enviado' })
    expect(within(recibo).getByText('R$ 42,90')).toBeInTheDocument()
  })

  it('H6.10-e QR Code gerado em Cobrar bate com a cobrança (nome, valor e identificador)', async () => {
    const user = userEvent.setup()
    const cobranca = readPix(atlas.id)!.cobrancas.find((c) => c.txid === 'COB1201')!
    render(<App />)
    await user.click(screen.getByLabelText('Código Pix (copia e cola)'))
    await user.paste(cobranca.payload)
    await user.click(screen.getByRole('button', { name: 'Ler código' }))
    expect(
      await screen.findByText('Este QR Code é de uma cobrança da sua conta'),
    ).toBeInTheDocument()
    expect(screen.getByText('Atlas Comercio de Aliment')).toBeInTheDocument()
    expect(screen.getByText('COB1201')).toBeInTheDocument()
    expect(screen.getByText('R$ 12.000,00')).toBeInTheDocument()
    expect(cobrancaDoQr(lerQrPix(cobranca.payload)!, [cobranca])).toBe(cobranca)
  })
})
