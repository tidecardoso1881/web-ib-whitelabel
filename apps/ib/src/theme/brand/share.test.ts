// Fica no IB, e não em @ib/tema, porque usa as marcas prontas do app (presetBrands).
import { decodeBrand, encodeBrand, readShareCode, shareableBrand } from '@ib/tema'
import { describe, expect, it } from 'vitest'
import { presetBrands } from '@ib/ui/theme/brands'

describe('link compartilhável', () => {
  it('codifica e lê de volta a mesma marca', async () => {
    const code = await encodeBrand(presetBrands[1])
    expect(code).toMatch(/^[\w-]+$/)
    expect(await decodeBrand(code)).toEqual(shareableBrand(presetBrands[1]))
  })

  it('deixa de fora imagens enviadas pelo visitante', async () => {
    const brand = {
      ...presetBrands[0],
      logo: { ...presetBrands[0].logo, default: 'data:image/png;base64,iVBORw0KGgo=' },
    }
    const decoded = await decodeBrand(await encodeBrand(brand))
    expect(decoded?.logo.default).toBeUndefined()
    expect(decoded?.logo.negative).toBe(presetBrands[0].logo.negative)
  })

  it.each(['', 'lixo!!', 'a'.repeat(9000), 'AAAA'])('ignora código inválido: %s', async (code) => {
    expect(await decodeBrand(code)).toBeNull()
  })

  it('lê o código do endereço', () => {
    expect(readShareCode('#marca=abc_-1')).toBe('abc_-1')
    expect(readShareCode('#outra=1')).toBeNull()
  })
})
