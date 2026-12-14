import { describe, expect, it } from 'vitest'
import { encargosPadrao, type Pagador } from '@/servicos/contratos/cobranca'
import {
  criarTitulos,
  lerPercentual,
  pagadoresComSalvos,
  quantidadeRecorrencias,
  validarEncargos,
} from './dadosEmissao'

function pagador(id: string, nome: string): Pagador {
  return {
    id,
    nome,
    documento: '123.456.789-09',
    email: 'pagador@example.test',
    cep: '12345-678',
    endereco: 'Rua Cedro do Luar, 12',
    grupo: 'Sem grupo',
  }
}

describe('Pagadores da busca da emissão', () => {
  const cadastrado = pagador('pagador-1', 'Armazém Lago de Cedro')
  const salvoAgora = pagador('pagador-2', 'Editora Luar de Cedro')

  it('inclui o pagador que a tela acabou de salvar enquanto a consulta não o traz', () => {
    expect(pagadoresComSalvos([cadastrado], [salvoAgora])).toEqual([cadastrado, salvoAgora])
  })

  it('não repete o pagador quando a consulta já o trouxe: vale o da consulta', () => {
    const daConsulta = { ...salvoAgora, grupo: 'Editoras' }
    expect(pagadoresComSalvos([cadastrado, daConsulta], [salvoAgora])).toEqual([
      cadastrado,
      daConsulta,
    ])
  })

  it('devolve a mesma lista quando não há nada a juntar', () => {
    const lista = [cadastrado]
    expect(pagadoresComSalvos(lista, [])).toBe(lista)
    expect(pagadoresComSalvos(lista, [cadastrado])).toBe(lista)
  })
})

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
