import { describe, expect, it } from 'vitest'
import { parseBrand } from './schema'

const valid = { name: 'Banco Teste', colors: { primary: '#123456' } }

describe('parseBrand', () => {
  it('aceita o mínimo e preenche os padrões', () => {
    const b = parseBrand(valid)
    expect(b?.login.layout).toBe('split-left')
    expect(b?.background.style).toBe('gradient')
    expect(b?.defaultTheme).toBe('dark')
  })

  it.each([
    ['cor em outro formato', { ...valid, colors: { primary: 'red' } }],
    ['injeção de CSS na cor', { ...valid, colors: { primary: '#000000;}body{display:none' } }],
    ['nome vazio', { ...valid, name: '' }],
    ['nome longo demais', { ...valid, name: 'x'.repeat(41) }],
    ['layout desconhecido', { ...valid, login: { layout: 'popup' } }],
    ['imagem de outro site', { ...valid, logo: { default: 'https://exemplo.com/logo.png' } }],
    ['imagem com //', { ...valid, logo: { default: '//exemplo.com/logo.png' } }],
    ['javascript na imagem', { ...valid, logo: { default: 'javascript:alert(1)' } }],
    ['data URL que não é imagem', { ...valid, logo: { default: 'data:text/html;base64,PGI+' } }],
    ['fonte fora da lista', { ...valid, fonts: { brand: 'Comic Sans' } }],
    ['não é objeto', 'texto'],
  ])('recusa %s', (_label, input) => {
    expect(parseBrand(input)).toBeNull()
  })

  it('aceita imagens do próprio site e enviadas pelo visitante', () => {
    const b = parseBrand({
      ...valid,
      logo: {
        default: '/brands/sinergia-soft/logo.svg',
        negative: 'data:image/png;base64,iVBORw0KGgo=',
      },
    })
    expect(b).not.toBeNull()
  })
})
