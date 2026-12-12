import { describe, expect, it } from 'vitest'
import { servicos } from '@/servicos'
import type { EntradaTransferencia } from '@/servicos/contratos/transferencias'

describe('confirmação de transferências', () => {
  it('registra um débito e um crédito em tentativas concorrentes da mesma TEF', async () => {
    const conta = 'atlas'
    const { destino, contaId } = await servicos.transferencias.consultarTitular({
      conta,
      agencia: '0001',
      numero: '23456-7',
    })
    const pedido: EntradaTransferencia = {
      id: 'teste-tef-concorrente',
      conta,
      canal: 'TEF',
      destino,
      destinoContaId: contaId,
      data: '2026-12-12T21:00:00-03:00',
      valor: 87.31,
      finalidade: 'Repasse entre contas',
      agendada: false,
    }

    const respostas = await Promise.all([
      servicos.transferencias.confirmar(pedido),
      servicos.transferencias.confirmar(pedido),
    ])
    expect(respostas[0]).toEqual(respostas[1])
    expect(respostas[0]).toMatchObject({ tipo: 'registrada', lancamento: { valor: -87.31 } })

    const origem = await servicos.lancamentos.listar({ conta, canal: 'TEF' })
    const destinoGrupo = await servicos.lancamentos.listar({ conta: 'nova-rota', canal: 'TEF' })
    expect(origem.itens.filter(({ id }) => id === pedido.id)).toEqual([
      expect.objectContaining({ valor: -87.31 }),
    ])
    expect(destinoGrupo.itens.filter(({ id }) => id === pedido.id)).toEqual([
      expect.objectContaining({ valor: 87.31 }),
    ])
  })
})
