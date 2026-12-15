import { beforeEach, describe, expect, it } from 'vitest'
import { centralDeAjudaSchema } from '@ib/contratos/ajuda'
import type { Armazenamento } from '../http'
import { criarAjudaSimulado } from './ajuda'
import { tarifasSimulado } from './tarifas'

const usuario = 'usuario-demo'

function memoria(): Armazenamento {
  const mapa = new Map<string, string>()
  return {
    get: (chave) => mapa.get(chave) ?? null,
    set: (chave, valor) => (valor === null ? mapa.delete(chave) : mapa.set(chave, valor)),
  }
}

let servico = criarAjudaSimulado(memoria())
beforeEach(() => {
  servico = criarAjudaSimulado(memoria())
})

describe('serviço simulado de ajuda', () => {
  it('H12.9-a tem as 6 categorias, com pelo menos 4 perguntas cada, e dados de atendimento', async () => {
    const central = centralDeAjudaSchema.parse(await servico.central())
    expect(central.categorias.map((c) => c.nome)).toEqual([
      'Pix',
      'Transferências',
      'Cobrança',
      'Cartões',
      'Crédito',
      'Acesso e segurança',
    ])
    for (const c of central.categorias) expect(c.perguntas.length).toBeGreaterThanOrEqual(4)
    const ids = central.categorias.flatMap((c) => c.perguntas.map((p) => p.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(central.atendimento.telefones.length).toBeGreaterThan(0)
    expect(central.atendimento.horario).not.toBe('')
  })

  it('H12.9-c guarda a avaliação de cada pergunta e a troca do voto vale', async () => {
    expect(await servico.avaliacoes({ usuario })).toEqual({})
    expect(await servico.avaliar({ usuario, pergunta: 'pix-agendar', voto: 'ajudou' })).toEqual({
      'pix-agendar': 'ajudou',
    })
    await servico.avaliar({ usuario, pergunta: 'seg-token', voto: 'nao-ajudou' })
    await servico.avaliar({ usuario, pergunta: 'pix-agendar', voto: 'nao-ajudou' })
    expect(await servico.avaliacoes({ usuario })).toEqual({
      'pix-agendar': 'nao-ajudou',
      'seg-token': 'nao-ajudou',
    })
  })

  it('recusa pergunta inexistente e usuário desconhecido', async () => {
    await expect(
      servico.avaliar({ usuario, pergunta: 'nao-existe', voto: 'ajudou' }),
    ).rejects.toMatchObject({ codigo: 'nao-encontrado' })
    await expect(servico.avaliacoes({ usuario: 'outra-pessoa' })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
  })
})

describe('serviço simulado de tarifas', () => {
  it('H12.8-a devolve o pacote e as seis tarifas avulsas pedidas', async () => {
    const { pacote, avulsas } = await tarifasSimulado.obter({ conta: 'atlas' })
    expect(pacote.mensalidade).toBeGreaterThan(0)
    expect(pacote.inclui.length).toBeGreaterThan(0)
    expect(avulsas.map((a) => a.servico)).toEqual([
      'TED',
      'Boleto emitido',
      'Boleto pago (recebido)',
      'Pix pessoa jurídica',
      'Saque',
      'Segunda via de cartão',
    ])
    await expect(tarifasSimulado.obter({ conta: 'outra' })).rejects.toMatchObject({
      codigo: 'nao-encontrado',
    })
  })
})
