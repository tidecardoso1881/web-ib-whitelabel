import { describe, expect, it } from 'vitest'
import { limitePessoaSchema, limitesSchema, verificacaoLimiteSchema } from '@ib/contratos/limites'
import { ErroServico } from '../http'
import { limitesSimulado } from './limites'

const conta = 'nova-rota'

describe('serviço simulado de limites', () => {
  it('lista os limites, ajusta o teto e verifica o novo disponível', async () => {
    const limites = limitesSchema.parse(await limitesSimulado.listar({ conta }))
    const anterior = limites.tipos.TED.pf
    const total = anterior.total + 1_000
    const alterado = limitePessoaSchema.parse(
      await limitesSimulado.ajustar({ conta, tipo: 'TED', pessoa: 'pf', total }),
    )
    expect(alterado.total).toBe(total)
    expect(alterado.disponivel).toBeCloseTo(anterior.disponivel + 1_000, 2)
    const atual = await limitesSimulado.listar({ conta })
    expect(atual.tipos.TED.pf).toEqual(alterado)
    expect(atual.tipos.TED.pj).toEqual(limites.tipos.TED.pj)

    const dentro = await limitesSimulado.verificar({
      conta,
      tipo: 'TED',
      pessoa: 'pf',
      valor: alterado.disponivel,
    })
    const acima = await limitesSimulado.verificar({
      conta,
      tipo: 'TED',
      pessoa: 'pf',
      valor: alterado.disponivel + 0.01,
    })
    expect(verificacaoLimiteSchema.parse(dentro)).toEqual({ permitido: true })
    expect(verificacaoLimiteSchema.parse(acima)).toEqual({ permitido: false })
  })

  it.each([
    ['listar', () => limitesSimulado.listar({ conta: '' })],
    ['ajustar', () => limitesSimulado.ajustar({ conta, tipo: 'TED', total: -1 })],
    ['verificar', () => limitesSimulado.verificar({ conta, tipo: 'TED', valor: Number.NaN })],
  ] as const)('%s rejeita entradas inválidas', async (_metodo, executar) => {
    const resposta = executar()
    await expect(resposta).rejects.toBeInstanceOf(ErroServico)
    await expect(resposta).rejects.toMatchObject({ codigo: 'validacao' })
  })
})
