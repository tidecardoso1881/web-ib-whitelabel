import QRCode from 'qrcode'
import type { Page } from '@playwright/test'
import {
  digitarToken,
  entrarDireto,
  expect,
  semRolagemLateral,
  test,
  violacoesDeAcessibilidade,
} from '../support/fixtures'

// H6.10 Ler QR Code: gestao-projeto/produto/epicos/E06-pix.md
const LER_QR = '/banco/pix/ler-qr'

/**
 * Cobrança fictícia de uma loja qualquer, com valor: BR Code de `buildBrCode` (lib/brcode.ts)
 * com chave pix@papelaria-exemplo.com.br, Papelaria Exemplo, Campinas, R$ 150,50, txid PED778.
 * Fica como texto porque o código do app usa o atalho "@/" que o TypeScript dos testes não lê.
 */
const QR_LOJA =
  '00020126640014br.gov.bcb.pix0128pix@papelaria-exemplo.com.br0210Pedido 7785204000053039865406150.505802BR5917Papelaria Exemplo6008Campinas62100506PED77863047B10'

const png = (texto: string) => QRCode.toBuffer(texto, { type: 'png', width: 360, margin: 4 })

// Imagem PNG de 1 × 1 ponto branco: uma "foto" sem QR Code.
const SEM_QR = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
)

async function enviarImagem(page: Page, nome: string, buffer: Buffer) {
  await page
    .getByRole('button', { name: 'Imagem do QR Code' })
    .setInputFiles({ name: nome, mimeType: 'image/png', buffer })
}

async function colarCodigo(page: Page, codigo: string) {
  await page.getByLabel('Código Pix (copia e cola)').fill(codigo)
  await page.getByRole('button', { name: 'Ler código' }).click()
}

async function senhaEletronica(page: Page) {
  const senha = page.getByRole('dialog', { name: 'Senha eletrônica' })
  const tecla = senha.getByRole('button', { name: /^\d ou \d$/ }).first()
  for (let i = 0; i < 6; i++) await tecla.click()
  await senha.getByRole('button', { name: 'Confirmar' }).click()
}

/**
 * Câmera falsa: o navegador "filma" um canvas com o QR Code desenhado.
 * Assim o teste passa pelo mesmo caminho da câmera de verdade (getUserMedia + vídeo).
 */
async function cameraComQr(page: Page, dataUrl: string) {
  await page.addInitScript((url) => {
    const md = navigator.mediaDevices
    if (!md) return
    md.getUserMedia = async () => {
      const img = new Image()
      img.src = url
      await img.decode()
      const c = document.createElement('canvas')
      c.width = 640
      c.height = 480
      const ctx = c.getContext('2d')!
      const desenhar = () => {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, 640, 480)
        ctx.drawImage(img, 170, 90, 300, 300)
      }
      desenhar()
      setInterval(desenhar, 100)
      return c.captureStream(10)
    }
  }, dataUrl)
}

test.describe('H6.10 Ler QR Code', () => {
  test('H6.10-a enviar a imagem de um QR Code Pix mostra quem recebe, a cidade e o valor', async ({
    page,
  }) => {
    await entrarDireto(page, LER_QR)
    await expect(page.getByRole('heading', { level: 1, name: 'Ler QR Code' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Você está em' })).toHaveText(
      /Início\s*Pix\s*Ler QR Code/,
    )
    await enviarImagem(page, 'cobranca.png', await png(QR_LOJA))
    await expect(page.getByRole('heading', { name: 'Confira o pagamento' })).toBeVisible()
    await expect(page.getByText('Papelaria Exemplo')).toBeVisible()
    await expect(page.getByText('Campinas')).toBeVisible()
    await expect(page.getByText('R$ 150,50')).toBeVisible()
    await semRolagemLateral(page)
  })

  test('H6.10-a o bloco "Pagar com QR Code" da tela inicial abre Ler QR Code', async ({ page }) => {
    await entrarDireto(page, '/banco/pix')
    await page.getByRole('button', { name: 'Pagar com QR Code' }).click()
    await expect(page).toHaveURL(/\/banco\/pix\/ler-qr$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Ler QR Code' })).toBeVisible()
  })

  test('H6.10-b imagem sem QR Code, ou com QR que não é Pix, mostra o aviso e deixa tentar de novo', async ({
    page,
  }) => {
    await entrarDireto(page, LER_QR)
    await enviarImagem(page, 'foto.png', SEM_QR)
    await expect(page.getByText('Não encontramos um QR Code Pix nesta imagem')).toBeVisible()
    await enviarImagem(page, 'site.png', await png('https://exemplo.com.br'))
    await expect(page.getByText('Não encontramos um QR Code Pix nesta imagem')).toBeVisible()
    // Pode tentar outra imagem ou colar o código.
    await expect(page.getByRole('button', { name: 'Imagem do QR Code' })).toBeEnabled()
    await colarCodigo(page, QR_LOJA)
    await expect(page.getByText('Papelaria Exemplo')).toBeVisible()
  })

  test('H6.10-c com câmera e permissão, o QR Code apontado é lido como na imagem', async ({
    page,
  }) => {
    await cameraComQr(page, await QRCode.toDataURL(QR_LOJA, { width: 300, margin: 4 }))
    await entrarDireto(page, LER_QR)
    await page.getByRole('button', { name: 'Abrir câmera' }).click()
    await expect(page.getByRole('heading', { name: 'Confira o pagamento' })).toBeVisible()
    await expect(page.getByText('Papelaria Exemplo')).toBeVisible()
    await expect(page.getByText('R$ 150,50')).toBeVisible()
  })

  test('H6.10-c sem permissão da câmera, a imagem continua disponível, sem erro', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      if (!navigator.mediaDevices) return
      navigator.mediaDevices.getUserMedia = () =>
        Promise.reject(new DOMException('Permissão negada', 'NotAllowedError'))
    })
    const erros: string[] = []
    page.on('pageerror', (e) => erros.push(e.message))
    await entrarDireto(page, LER_QR)
    await page.getByRole('button', { name: 'Abrir câmera' }).click()
    await expect(page.getByText(/Você não permitiu o acesso à câmera/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Imagem do QR Code' })).toBeEnabled()
    await enviarImagem(page, 'cobranca.png', await png(QR_LOJA))
    await expect(page.getByText('Papelaria Exemplo')).toBeVisible()
    expect(erros).toEqual([])
  })

  test('H6.10-d confirmar com senha e token mostra o comprovante; token recusado deixa tentar', async ({
    page,
  }) => {
    // Quantos Pix enviados a tela inicial mostra antes de pagar.
    await entrarDireto(page, '/banco/pix')
    const resumo = page.getByRole('region', { name: 'Resumo das transações' })
    const enviados = resumo.getByRole('listitem').filter({ hasText: 'Pix enviados' })
    const antes = Number((await enviados.innerText()).match(/\d+/)?.[0])
    await page.getByRole('button', { name: 'Pagar com QR Code' }).click()
    await colarCodigo(page, QR_LOJA)
    await page.getByRole('button', { name: 'Pagar' }).click()
    await senhaEletronica(page)
    const token = await digitarToken(page, '000000')
    await expect(token.getByText(/Token inválido/)).toBeVisible()
    await token.getByRole('textbox', { name: 'Número 1 de 6' }).click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('123456')
    await token.getByRole('button', { name: 'Autenticar' }).click()
    const comprovante = page.getByRole('region', { name: 'Pix enviado' })
    await expect(comprovante.getByRole('heading', { level: 2, name: 'Pix enviado' })).toBeVisible()
    await expect(comprovante.getByText('R$ 150,50')).toBeVisible()
    await expect(comprovante.getByText('PED778')).toBeVisible()
    await expect(
      comprovante.getByRole('button', { name: 'Copiar identificador do Pix' }),
    ).toBeVisible()
    // O Pix aparece na tela inicial: um enviado a mais no resumo.
    await page.getByRole('link', { name: 'Voltar para o Pix' }).click()
    await expect(enviados).toContainText(`${antes + 1} Pix enviados`)
  })

  test('H6.10-e QR Code gerado em Cobrar bate com a cobrança (nome, valor e identificador)', async ({
    page,
  }) => {
    await entrarDireto(page, LER_QR)
    await expect(page.getByRole('heading', { level: 1, name: 'Ler QR Code' })).toBeVisible()
    // Mesma cobrança "Pedido 1201" que a conta Atlas tem em Cobrar (src/demo/pix.ts).
    const payload =
      '00020126510014br.gov.bcb.pix0114112223330001810211Pedido 1201520400005303986540812000.005802BR5925Atlas Comercio de Aliment6009Sao Paulo62110507COB12016304DE58'
    await enviarImagem(page, 'cobranca-1201.png', await png(payload))
    await expect(page.getByText('Este QR Code é de uma cobrança da sua conta')).toBeVisible()
    await expect(page.getByText('Atlas Comercio de Aliment')).toBeVisible()
    await expect(page.getByText('R$ 12.000,00')).toBeVisible()
    await expect(page.getByText('COB1201')).toBeVisible()
  })

  test('H6.10 acessibilidade da leitura e da conferência, sem violações', async ({ page }) => {
    // label-content-name-mismatch: botão do avatar ("MD" × "Menu de Marina Duarte"), achado já
    // reportado pelo QA no portal; não é desta tela.
    const ignorar = ['label-content-name-mismatch']
    await entrarDireto(page, LER_QR)
    await expect(page.getByRole('heading', { level: 1, name: 'Ler QR Code' })).toBeVisible()
    expect(await violacoesDeAcessibilidade(page, ignorar)).toEqual([])
    await colarCodigo(page, QR_LOJA)
    await expect(page.getByRole('heading', { name: 'Confira o pagamento' })).toBeVisible()
    expect(await violacoesDeAcessibilidade(page, ignorar)).toEqual([])
  })
})
