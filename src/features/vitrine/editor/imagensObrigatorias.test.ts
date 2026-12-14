import { describe, expect, it } from 'vitest'
import { neutralBrand } from '@/brands'
import {
  IMAGENS_OBRIGATORIAS,
  contagemImagensFaltando,
  imagensFaltando,
  mensagemImagensFaltando,
} from './imagensObrigatorias'

const png = 'data:image/png;base64,iVBORw0KGgo='
const comLogos = (logo: { default?: string; negative?: string; symbol?: string }) => ({
  ...neutralBrand,
  logo,
})

describe('Imagens obrigatórias do Monte seu banco', () => {
  it('P20-d as obrigatórias são o logo normal, o logo negativo e o símbolo', () => {
    expect(IMAGENS_OBRIGATORIAS.map((i) => i.nome)).toEqual([
      'logo normal',
      'logo negativo',
      'símbolo',
    ])
  })

  it('P20-d imagensFaltando devolve só o que ainda não foi importado', () => {
    expect(imagensFaltando(comLogos({}))).toEqual(['logo normal', 'logo negativo', 'símbolo'])
    expect(imagensFaltando(comLogos({ default: png }))).toEqual(['logo negativo', 'símbolo'])
    expect(imagensFaltando(comLogos({ default: png, symbol: png }))).toEqual(['logo negativo'])
    expect(imagensFaltando(comLogos({ default: png, negative: png, symbol: png }))).toEqual([])
  })

  it('a mensagem lista só o que falta, em português corrido', () => {
    expect(mensagemImagensFaltando(['logo normal', 'logo negativo', 'símbolo'])).toBe(
      'Para seguir, importe: logo normal, logo negativo e símbolo',
    )
    expect(mensagemImagensFaltando(['logo negativo', 'símbolo'])).toBe(
      'Para seguir, importe: logo negativo e símbolo',
    )
    expect(mensagemImagensFaltando(['símbolo'])).toBe('Para seguir, importe: símbolo')
  })

  it('a contagem concorda com o número de imagens', () => {
    expect(contagemImagensFaltando(['a'])).toBe('Falta 1 imagem')
    expect(contagemImagensFaltando(['a', 'b'])).toBe('Faltam 2 imagens')
    expect(contagemImagensFaltando(['a', 'b', 'c'])).toBe('Faltam 3 imagens')
  })
})
