import { jsPDF } from 'jspdf'
import { describe, expect, it } from 'vitest'
import { deriveTokens } from '@/theme/brand/derive'
import { presetBrands } from '@/brands'
import { buildReceiptPdf, toRgb } from './receiptPdf'

describe('Comprovante em PDF', () => {
  it('lê as cores dos tokens, com transparência misturada ao branco', () => {
    expect(toRgb('#0a0b0c')).toEqual([10, 11, 12])
    expect(toRgb('#fff')).toEqual([255, 255, 255])
    expect(toRgb('#00000080')).toEqual([127, 127, 127])
    expect(toRgb('rgb(0 0 0 / 50%)')).toEqual([128, 128, 128])
  })

  it('monta uma página A4 com os dados, o código e o valor', () => {
    const doc = buildReceiptPdf(
      jsPDF,
      {
        title: 'Comprovante',
        status: 'Concluída',
        account: { name: 'Empresa Teste Ltda.', details: 'Agência 0001 · Conta 12345-6' },
        rows: [
          { label: 'Tipo', value: 'TED enviada' },
          { label: 'Para', value: 'Fornecedor Alfa Ltda.' },
        ],
        amountLabel: 'Valor enviado',
        amount: 5200,
        authCode: 'E1234ABCD000001',
        issuedAt: new Date(2026, 11, 12, 10, 30),
        fileName: 'comprovante-teste',
      },
      deriveTokens(presetBrands[0], 'light'),
    )
    expect(doc.getNumberOfPages()).toBe(1)
    const text = doc.output()
    expect(text).toContain('E1234ABCD000001')
    expect(text).toContain('Fornecedor Alfa Ltda.')
    expect(text).toContain('12/12/2026')
  })
})
