// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { neutralBrand } from '@ib/ui/theme/brands'
import { PREVIEW_BRAND } from '@ib/tema/preview'
import { readPreviewMessage } from './previewMessage'

describe('marca recebida na prévia', () => {
  const origin = window.location.origin
  const data = { type: PREVIEW_BRAND, brand: neutralBrand, theme: 'light', onlyBackground: true }

  it('P18-e recusa mensagens de outra origem ou de outra janela', () => {
    expect(
      readPreviewMessage({ origin: 'https://outro.example', source: window, data }, origin, window),
    ).toBeNull()
    expect(readPreviewMessage({ origin, source: null, data }, origin, window)).toBeNull()
  })

  it('P18-e valida a marca e as opções antes de aceitar uma mensagem do editor', () => {
    const receive = (payload: unknown) =>
      readPreviewMessage({ origin, source: window, data: payload }, origin, window)
    expect(receive(data)).toEqual(data)
    expect(receive({ ...data, brand: { ...neutralBrand, colors: { primary: 'red' } } })).toBeNull()
    expect(receive({ ...data, theme: 'system' })).toBeNull()
    expect(receive({ ...data, onlyBackground: 1 })).toBeNull()
  })
})
