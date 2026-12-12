import { describe, expect, it } from 'vitest'
import {
  decisoesAprovacoesSchema,
  paginaAprovacoesSchema,
  pendenciaSchema,
  type Pendencia,
} from '../contratos/aprovacoes'
import { ErroServico } from '../http'
import { aprovacoesSimulado } from './aprovacoes'
import { lancamentosSimulado } from './lancamentos'

const conta = 'atlas'
const pedido = {
  tipo: 'TED',
  descricao: 'Pagamento de material',
  valor: 715.55,
  lancamento: {
    data: '2026-12-07',
    canal: 'TED',
    tipo: 'TED enviada',
    contraparte: 'Papelaria Vale da Lua',
    valor: -715.55,
  },
} satisfies Pick<Pendencia, 'tipo' | 'descricao' | 'valor' | 'lancamento'>

describe('serviço simulado de aprovações', () => {
  it('lista pendências, registra aprovações no razão e guarda o motivo da reprovação', async () => {
    const primeira = await aprovacoesSimulado.enfileirar({ conta, pendencia: pedido })
    const segunda = await aprovacoesSimulado.enfileirar({ conta, pendencia: pedido })
    const terceira = await aprovacoesSimulado.enfileirar({ conta, pendencia: pedido })
    expect(pendenciaSchema.parse(primeira)).toMatchObject({ status: 'pendente' })
    expect(primeira.id).not.toBe(segunda.id)

    const lista = await aprovacoesSimulado.listar({
      conta,
      tipo: 'TED',
      status: 'pendente',
      tamanho: 1,
    })
    expect(paginaAprovacoesSchema.parse(lista)).toMatchObject({
      itens: [terceira],
      pagina: 1,
      tamanho: 1,
    })
    expect(lista.pendentesPorTipo.TED).toBe(lista.total)
    expect(lista.total).toBeGreaterThan(1)

    const aprovadas = await aprovacoesSimulado.aprovarEmLote({
      conta,
      ids: [primeira.id, segunda.id],
    })
    expect(decisoesAprovacoesSchema.parse(aprovadas)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: primeira.id, status: 'aprovada' }),
        expect.objectContaining({ id: segunda.id, status: 'aprovada' }),
      ]),
    )
    await expect(
      lancamentosSimulado.obter({ conta, id: `aprovacao-${primeira.id}` }),
    ).resolves.toMatchObject({ status: 'efetivado', valor: -715.55 })
    await expect(aprovacoesSimulado.aprovarEmLote({ conta, ids: [primeira.id] })).resolves.toEqual(
      [],
    )

    const motivo = 'Documento precisa ser conferido.'
    const reprovadas = await aprovacoesSimulado.reprovar({ conta, ids: [terceira.id], motivo })
    expect(decisoesAprovacoesSchema.parse(reprovadas)).toEqual([
      expect.objectContaining({ id: terceira.id, status: 'reprovada', motivo }),
    ])
    await expect(
      lancamentosSimulado.obter({ conta, id: `aprovacao-${terceira.id}` }),
    ).rejects.toMatchObject({ codigo: 'nao-encontrado' })
  })

  it.each([
    ['listar', () => aprovacoesSimulado.listar({ conta, tamanho: 0 })],
    [
      'enfileirar',
      () => aprovacoesSimulado.enfileirar({ conta, pendencia: { ...pedido, valor: -1 } }),
    ],
    ['aprovarEmLote', () => aprovacoesSimulado.aprovarEmLote({ conta, ids: [] })],
    ['reprovar', () => aprovacoesSimulado.reprovar({ conta, ids: ['pendencia-1'], motivo: ' ' })],
  ] as const)('%s rejeita entradas inválidas', async (_metodo, executar) => {
    const resposta = executar()
    await expect(resposta).rejects.toBeInstanceOf(ErroServico)
    await expect(resposta).rejects.toMatchObject({ codigo: 'validacao' })
  })
})
