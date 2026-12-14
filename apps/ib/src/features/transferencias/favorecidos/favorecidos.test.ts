import { describe, expect, it } from 'vitest'
import type { Favorecido } from '@/servicos/contratos/favorecidos'
import { correspondeBusca, csvFavorecidos } from './favorecidos'

const exemplo: Favorecido = {
  id: 'favor-1',
  nome: 'Ateliê Vale Claro',
  documento: '31.483.839/0001-51',
  banco: '001',
  agencia: '0001',
  conta: '87542-0',
  tipoConta: 'corrente',
}

describe('favorecidos', () => {
  it.each(['  ATELIE VALE  ', '31483839000151', 'Banco Aurora', '87542-0'])(
    'encontra o favorecido por %s',
    (entrada) => expect(correspondeBusca(exemplo, entrada)).toBe(true),
  )

  it('ignora registros fora do termo pesquisado', () => {
    expect(correspondeBusca(exemplo, 'Gráfica')).toBe(false)
  })

  it('exporta o nome entre aspas e neutraliza fórmulas da planilha', () => {
    const csv = csvFavorecidos([{ ...exemplo, nome: '=A1&"Teste"' }])
    expect(csv).toContain(`\r\n"'=A1&""Teste""";"31.483.839/0001-51";"001 - Banco Aurora"`)
  })
})
