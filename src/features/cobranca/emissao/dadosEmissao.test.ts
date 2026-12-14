import { describe, expect, it } from 'vitest'
import { encargosPadrao } from '@/servicos/contratos/cobranca'
import {
  criarTitulos,
  lerPercentual,
  quantidadeRecorrencias,
  validarEncargos,
} from './dadosEmissao'

describe('Datas e valores da emissão', () => {
  it('preserva o total em centavos e ajusta vencimentos de fim de semana', () => {
    const titulos = criarTitulos(
      {
        cedenteId: '1',
        tipo: 'parcelado',
        valor: 300.01,
        vencimento: '2026-12-10',
        descricao: 'Teste',
      },
      3,
      encargosPadrao,
    )
    expect(titulos.map(({ valor, vencimento }) => [valor, vencimento])).toEqual([
      [100.01, '2026-12-10'],
      [100, '2027-01-11'],
      [100, '2027-02-10'],
    ])
  })

  it('só inclui na recorrência os vencimentos úteis até a data de fim', () => {
    expect(quantidadeRecorrencias(new Date(2026, 11, 10), new Date(2027, 0, 10))).toBe(1)
    expect(quantidadeRecorrencias(new Date(2026, 11, 10), new Date(2027, 0, 11))).toBe(2)
  })

  it('aceita percentual com vírgula, rejeita vazio e exige data para o desconto', () => {
    expect(lerPercentual('1,20')).toBe(1.2)
    expect(lerPercentual('')).toBeNaN()
    expect(validarEncargos({ ...encargosPadrao, desconto: 5 }, '2026-12-10')).toEqual([
      expect.objectContaining({ path: ['encargos', 'descontoAte'] }),
    ])
  })
})
