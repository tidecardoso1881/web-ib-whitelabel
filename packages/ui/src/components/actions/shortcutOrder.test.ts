import { describe, expect, it } from 'vitest'
import {
  alternarVisivel,
  estadoPadrao,
  lerAtalhos,
  mover,
  serializarAtalhos,
  visiveis,
} from './shortcutOrder'

const padrao = ['a', 'b', 'c', 'd']

describe('lerAtalhos', () => {
  it('P00b-n sem nada salvo: todos visíveis na ordem predefinida', () => {
    expect(lerAtalhos(null, padrao)).toEqual({ ordem: padrao, ocultos: [] })
    expect(visiveis(lerAtalhos(null, padrao))).toEqual(padrao)
  })

  it('lixo volta ao padrão', () => {
    for (const bruto of [
      '{lixo',
      '42',
      '"a"',
      '{"versao":3}',
      '{"versao":2,"ordem":1,"ocultos":[]}',
      '[1,2]',
    ]) {
      expect(lerAtalhos(bruto, padrao)).toEqual(estadoPadrao(padrao))
    }
  })

  it('formato antigo (lista dos visíveis): o resto fica oculto, na ordem predefinida', () => {
    expect(lerAtalhos('["c","a"]', padrao)).toEqual({ ordem: padrao, ocultos: ['b', 'd'] })
  })

  it('formato novo: respeita a ordem e os ocultos', () => {
    const bruto = serializarAtalhos({ ordem: ['c', 'a', 'd', 'b'], ocultos: ['d'] })
    const estado = lerAtalhos(bruto, padrao)
    expect(estado).toEqual({ ordem: ['c', 'a', 'd', 'b'], ocultos: ['d'] })
    expect(visiveis(estado)).toEqual(['c', 'a', 'b'])
  })

  it('descarta ids que não existem mais e repetidos', () => {
    const bruto = '{"versao":2,"ordem":["x","b","b","a"],"ocultos":["y","c"]}'
    expect(lerAtalhos(bruto, padrao)).toEqual({ ordem: ['b', 'a', 'c', 'd'], ocultos: ['c'] })
  })

  it('P00b-o atalho novo (fora do salvo) entra visível no fim, nos dois formatos', () => {
    expect(lerAtalhos('["b","a"]', padrao)).toEqual({ ordem: padrao, ocultos: ['c', 'd'] })
    const novo = lerAtalhos('{"versao":2,"ordem":["b","a"],"ocultos":["c"]}', padrao)
    expect(novo).toEqual({ ordem: ['b', 'a', 'c', 'd'], ocultos: ['c'] })
    expect(visiveis(novo)).toEqual(['b', 'a', 'd'])
  })
})

describe('mover e alternarVisivel', () => {
  it('move para outra posição e ignora posições inválidas', () => {
    const e = estadoPadrao(padrao)
    expect(mover(e, 'a', 2).ordem).toEqual(['b', 'c', 'a', 'd'])
    expect(mover(e, 'd', 0).ordem).toEqual(['d', 'a', 'b', 'c'])
    expect(mover(e, 'a', -1)).toBe(e)
    expect(mover(e, 'a', 9)).toBe(e)
    expect(mover(e, 'zz', 1)).toBe(e)
  })

  it('oculta e mostra sem mexer na ordem', () => {
    const e = alternarVisivel(estadoPadrao(padrao), 'b', false)
    expect(e).toEqual({ ordem: padrao, ocultos: ['b'] })
    expect(alternarVisivel(e, 'b', false).ocultos).toEqual(['b'])
    expect(alternarVisivel(e, 'b', true).ocultos).toEqual([])
  })
})
