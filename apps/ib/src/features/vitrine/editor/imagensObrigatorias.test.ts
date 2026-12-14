import { describe, expect, it } from 'vitest'
import { neutralBrand } from '@ib/ui/theme/brands'
import {
  IMAGENS_OBRIGATORIAS,
  contagemImagensFaltando,
  imagensFaltando,
  mensagemImagensFaltando,
} from './imagensObrigatorias'

const png = 'data:image/png;base64,iVBORw0KGgo='
const comImagens = (
  logo: { default?: string; negative?: string; symbol?: string },
  imagemDoLogin?: string,
) => ({
  ...neutralBrand,
  logo,
  login: { ...neutralBrand.login, image: imagemDoLogin },
})
const todosOsLogos = { default: png, negative: png, symbol: png }

describe('Imagens obrigatórias do Monte seu banco', () => {
  it('P20-d as obrigatórias são os três logos e a imagem do login', () => {
    expect(IMAGENS_OBRIGATORIAS.map((i) => i.nome)).toEqual([
      'logo normal',
      'logo negativo',
      'símbolo',
      'imagem do login',
    ])
  })

  it('P20-d imagensFaltando devolve só o que ainda não foi importado', () => {
    expect(imagensFaltando(comImagens({}))).toEqual([
      'logo normal',
      'logo negativo',
      'símbolo',
      'imagem do login',
    ])
    expect(imagensFaltando(comImagens({ default: png }))).toEqual([
      'logo negativo',
      'símbolo',
      'imagem do login',
    ])
    expect(imagensFaltando(comImagens({ default: png, symbol: png }, png))).toEqual([
      'logo negativo',
    ])
    expect(imagensFaltando(comImagens(todosOsLogos, png))).toEqual([])
  })

  it('P20b-a só faltando a imagem do login, ela é a única que a lista devolve', () => {
    expect(imagensFaltando(comImagens(todosOsLogos))).toEqual(['imagem do login'])
  })

  it('a mensagem lista só o que falta, em português corrido', () => {
    expect(
      mensagemImagensFaltando(['logo normal', 'logo negativo', 'símbolo', 'imagem do login']),
    ).toBe('Para seguir, importe: logo normal, logo negativo, símbolo e imagem do login')
    expect(mensagemImagensFaltando(['logo negativo', 'imagem do login'])).toBe(
      'Para seguir, importe: logo negativo e imagem do login',
    )
    expect(mensagemImagensFaltando(['imagem do login'])).toBe(
      'Para seguir, importe: imagem do login',
    )
  })

  it('a contagem concorda com o número de imagens', () => {
    expect(contagemImagensFaltando(['a'])).toBe('Falta 1 imagem')
    expect(contagemImagensFaltando(['a', 'b'])).toBe('Faltam 2 imagens')
    expect(contagemImagensFaltando(['a', 'b', 'c', 'd'])).toBe('Faltam 4 imagens')
  })
})
