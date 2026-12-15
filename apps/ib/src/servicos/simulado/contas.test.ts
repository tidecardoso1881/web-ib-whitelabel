// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { registrarLancamento } from '@/demo/lancamentos'
import { readSession, startSession } from '@/demo/session'
import { demoUser } from '@/demo/usuarios'
import { contaBancariaSchema, listaContasSchema } from '@ib/contratos/contas'
import { saldoSchema } from '@ib/contratos/lancamentos'
import { ErroServico } from '../http'
import '../web'
import { contasSimulado } from './contas'

const [atlas, outraConta] = demoUser.contas

beforeEach(() => startSession(demoUser.id))
afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

describe('Contas do usuário', () => {
  it('lista as contas da sessão com saldo e valida a consulta', async () => {
    const lista = listaContasSchema.parse(await contasSimulado.listar())
    expect(lista.itens.map(({ id }) => id)).toEqual(demoUser.contas.map(({ id }) => id))
    await expect(contasSimulado.listar({ usuario: 'outro' } as never)).rejects.toMatchObject({
      codigo: 'validacao',
    })
  })

  it('obtém os dados da conta pelo identificador', async () => {
    await expect(contasSimulado.obter({ conta: atlas.id })).resolves.toEqual(
      contaBancariaSchema.parse(atlas),
    )
    await expect(contasSimulado.obter({ conta: '' })).rejects.toMatchObject({ codigo: 'validacao' })
    await expect(contasSimulado.obter({ conta: 'inexistente' })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
  })

  it('troca a conta ativa sem alterar a seleção quando a entrada é inválida', async () => {
    const selecionada = contaBancariaSchema.parse(
      await contasSimulado.trocar({ conta: outraConta.id }),
    )
    expect(selecionada.id).toBe(outraConta.id)
    expect(readSession()?.accountId).toBe(outraConta.id)
    await expect(contasSimulado.trocar({ conta: ' ' })).rejects.toMatchObject({
      codigo: 'validacao',
    })
    expect(readSession()?.accountId).toBe(outraConta.id)
  })

  it('lê o saldo atualizado pelo razão', async () => {
    registrarLancamento(atlas.id, {
      data: new Date().toISOString(),
      canal: 'TED',
      tipo: 'TED recebida',
      contraparte: 'Madeireira Colina Azul',
      valor: 1_000,
      status: 'efetivado',
    })
    const resultado = saldoSchema.parse(await contasSimulado.saldo({ conta: atlas.id }))
    expect(resultado.saldo).toBe(atlas.saldo + 1_000)
    await expect(contasSimulado.saldo({ conta: '' })).rejects.toMatchObject({ codigo: 'validacao' })
  })

  it('recusa acesso à conta quando o usuário não tem sessão', async () => {
    sessionStorage.clear()
    await expect(contasSimulado.listar()).rejects.toBeInstanceOf(ErroServico)
    await expect(contasSimulado.trocar({ conta: atlas.id })).rejects.toMatchObject({
      codigo: 'nao-autorizado',
    })
    expect(readSession()).toBeNull()
  })
})
