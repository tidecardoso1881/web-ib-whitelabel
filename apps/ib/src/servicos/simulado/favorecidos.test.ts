import { describe, expect, it } from 'vitest'
import {
  favorecidoSchema,
  paginaFavorecidosSchema,
  remocaoFavorecidoSchema,
  type Favorecido,
} from '@ib/contratos/favorecidos'
import { ErroServico } from '../http'
import { favorecidosSimulado } from './favorecidos'

const conta = 'atelie-verde'
const dados = {
  nome: 'Ateliê Sombra de Ipê',
  documento: '31.483.839/0001-03',
  banco: '001',
  agencia: '0001',
  conta: '12345-6',
  tipoConta: 'corrente',
} satisfies Omit<Favorecido, 'id'>

describe('serviço simulado de favorecidos', () => {
  it('pagina a lista, cria, atualiza e remove um favorecido da conta', async () => {
    const paginaAntes = paginaFavorecidosSchema.parse(
      await favorecidosSimulado.listar({ conta, pagina: 2, tamanho: 3 }),
    )
    expect(paginaAntes).toMatchObject({ pagina: 2, tamanho: 3 })
    expect(paginaAntes.itens).toHaveLength(3)

    const cadastrado = favorecidoSchema.parse(
      await favorecidosSimulado.salvar({ conta, favorecido: dados }),
    )
    const editado = favorecidoSchema.parse(
      await favorecidosSimulado.salvar({ conta, favorecido: { ...cadastrado, apelido: 'Ateliê' } }),
    )
    expect(editado).toMatchObject({ id: cadastrado.id, apelido: 'Ateliê' })
    const lista = await favorecidosSimulado.listar({ conta })
    expect(lista.total).toBe(paginaAntes.total + 1)
    expect(lista.itens).toContainEqual(editado)
    const outraConta = await favorecidosSimulado.listar({ conta: 'atlas' })
    expect(outraConta.itens.map(({ id }) => id)).not.toContain(editado.id)

    const removido = await favorecidosSimulado.remover({ conta, id: editado.id })
    expect(remocaoFavorecidoSchema.parse(removido)).toEqual({ removido: true })
    await expect(favorecidosSimulado.remover({ conta, id: editado.id })).resolves.toEqual({
      removido: false,
    })
    await expect(favorecidosSimulado.listar({ conta })).resolves.toMatchObject({
      total: paginaAntes.total,
    })
  })

  it.each([
    ['listar', () => favorecidosSimulado.listar({ conta, pagina: -1 })],
    [
      'salvar',
      () => favorecidosSimulado.salvar({ conta, favorecido: { ...dados, documento: 'inválido' } }),
    ],
    ['remover', () => favorecidosSimulado.remover({ conta, id: '' })],
  ] as const)('%s rejeita entradas inválidas', async (_metodo, executar) => {
    const resposta = executar()
    await expect(resposta).rejects.toBeInstanceOf(ErroServico)
    await expect(resposta).rejects.toMatchObject({ codigo: 'validacao' })
  })
})
