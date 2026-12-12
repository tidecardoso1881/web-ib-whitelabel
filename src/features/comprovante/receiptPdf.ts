import type { jsPDF } from 'jspdf'
import { deriveTokens, type BrandTokens } from '@/theme/brand/derive'
import type { BrandConfig } from '@/theme/brand/schema'

/**
 * Comprovante em PDF a partir de um modelo único (não é um print da tela): logo da marca,
 * título, conta de origem, status, grade de rótulo e valor, código de autenticação, faixa do
 * valor e data e hora de emissão. Serve para qualquer comprovante do banco (Extrato, Pix...).
 * As cores saem dos tokens da marca no tema claro, porque o papel é branco.
 */
export interface ReceiptData {
  /** Ex.: "Comprovante de Pix". */
  title: string
  status: string
  account: { name: string; details: string }
  rows: { label: string; value: string }[]
  amountLabel: string
  amount: number
  authCode: string
  issuedAt: Date
  /** Nome do arquivo, sem ".pdf". */
  fileName: string
}

type Rgb = [number, number, number]

/** Lê uma cor dos tokens (#rgb, #rrggbb, #rrggbbaa ou função rgb) e mistura com o branco se transparente. */
export function toRgb(color: string): Rgb {
  const c = color.trim()
  let r = 0
  let g = 0
  let b = 0
  let a = 1
  if (c.startsWith('#')) {
    const h = c.length <= 5 ? [...c.slice(1)].map((x) => x + x).join('') : c.slice(1)
    r = parseInt(h.slice(0, 2), 16)
    g = parseInt(h.slice(2, 4), 16)
    b = parseInt(h.slice(4, 6), 16)
    if (h.length === 8) a = parseInt(h.slice(6, 8), 16) / 255
  } else {
    const n = c.match(/[\d.]+%?/g) ?? []
    ;[r, g, b] = n.slice(0, 3).map(Number)
    if (n[3]) a = n[3].endsWith('%') ? parseFloat(n[3]) / 100 : Number(n[3])
  }
  const mix = (v: number) => Math.round(v * a + 255 * (1 - a))
  return [mix(r), mix(g), mix(b)]
}

const money = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/ /g, ' ')

const when = (d: Date) =>
  `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`

/** Monta o PDF (A4, em mm). `logo` é uma imagem PNG já pronta, com a proporção dela. */
export function buildReceiptPdf(
  JsPdf: typeof jsPDF,
  data: ReceiptData,
  tokens: BrandTokens,
  logo?: { png: string; ratio: number },
): jsPDF {
  const doc = new JsPdf({ unit: 'mm', format: 'a4' })
  const ink = toRgb(tokens['content-on-light'])
  const soft = toRgb(tokens['content-on-light-secondary'])
  const line = toRgb(tokens['line-light'])
  const accent = toRgb(tokens['brand-action'])
  const band = toRgb(tokens['brand-primary-subtle'])
  const W = 210
  const M = 20
  let y = M

  // Topo: logo à esquerda, título na cor da marca à direita.
  if (logo) {
    const h = 12
    const w = Math.min(50, h * logo.ratio)
    doc.addImage(logo.png, 'PNG', M, y, w, w / logo.ratio)
  }
  doc
    .setFont('helvetica', 'bold')
    .setFontSize(16)
    .setTextColor(...accent)
  doc.text(data.title, W - M, y + 8, { align: 'right' })
  y += 20
  doc
    .setDrawColor(...line)
    .setLineWidth(0.4)
    .line(M, y, W - M, y)
  y += 10

  // Conta de origem e status.
  doc
    .setFont('helvetica', 'bold')
    .setFontSize(11)
    .setTextColor(...ink)
  doc.text(data.account.name, M, y)
  doc
    .setFont('helvetica', 'normal')
    .setFontSize(10)
    .setTextColor(...accent)
  doc.text(data.status, W - M, y, { align: 'right' })
  y += 5
  doc.setFontSize(9).setTextColor(...soft)
  doc.text(data.account.details, M, y)
  y += 12

  // Grade de duas colunas: rótulo em cima, valor embaixo.
  const colW = (W - 2 * M) / 2
  data.rows.forEach((row, i) => {
    const x = M + (i % 2) * colW
    doc
      .setFontSize(9)
      .setTextColor(...soft)
      .setFont('helvetica', 'normal')
    doc.text(row.label, x, y)
    doc.setFontSize(11).setTextColor(...ink)
    doc.text(doc.splitTextToSize(row.value, colW - 6), x, y + 5.5)
    if (i % 2 === 1 || i === data.rows.length - 1) y += 15
  })

  doc.setFontSize(9).setTextColor(...soft)
  doc.text('Código de autenticação', M, y)
  doc
    .setFont('courier', 'normal')
    .setFontSize(11)
    .setTextColor(...ink)
  doc.text(data.authCode, M, y + 5.5)
  y += 16

  // Faixa do valor.
  doc.setFillColor(...band).roundedRect(M, y, W - 2 * M, 16, 2, 2, 'F')
  doc
    .setFont('helvetica', 'normal')
    .setFontSize(11)
    .setTextColor(...ink)
  doc.text(data.amountLabel, M + 6, y + 10)
  doc.setFont('helvetica', 'bold').setFontSize(14)
  doc.text(money(data.amount), W - M - 6, y + 10.5, { align: 'right' })
  y += 28

  doc.setDrawColor(...line).line(M, y, W - M, y)
  y += 7
  doc
    .setFont('helvetica', 'normal')
    .setFontSize(9)
    .setTextColor(...soft)
  doc.text(`Emitido em ${when(data.issuedAt)}`, M, y)
  doc.text('Comprovante de demonstração, sem valor legal.', W - M, y, { align: 'right' })
  return doc
}

/** Transforma o logo (SVG, PNG ou link) em PNG para o PDF. Sem logo ou com erro, segue sem. */
async function logoPng(src: string | undefined) {
  if (!src) return undefined
  try {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = src
    await img.decode()
    const ratio = img.naturalWidth / img.naturalHeight || 3
    const canvas = document.createElement('canvas')
    canvas.height = 120
    canvas.width = Math.round(120 * ratio)
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
    return { png: canvas.toDataURL('image/png'), ratio }
  } catch {
    return undefined
  }
}

/** Gera e baixa o PDF do comprovante com a marca atual. */
export async function downloadReceiptPdf(data: ReceiptData, brand: BrandConfig) {
  const [{ jsPDF }, logo] = await Promise.all([
    import('jspdf'),
    logoPng(brand.logo.default ?? brand.logo.negative),
  ])
  buildReceiptPdf(jsPDF, data, deriveTokens(brand, 'light'), logo).save(`${data.fileName}.pdf`)
}
