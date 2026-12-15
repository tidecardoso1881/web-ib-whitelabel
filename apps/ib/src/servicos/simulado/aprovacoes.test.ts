import { describe, expect, it, vi } from 'vitest'
import { lerLancamentos, saldoAtual } from '@/demo/lancamentos'
import { lerPixSalvo } from '@/demo/pix'
import {
  decisoesAprovacoesSchema,
  idLancamentoAprovacao,
  paginaAprovacoesSchema,
  pendenciaSchema,
  type Pendencia,
} from '@ib/contratos/aprovacoes'
import type { LinhaLote } from '@ib/contratos/lotes'
import { ErroServico } from '../http'
import { aprovacoesSimulado } from './aprovacoes'
import { lancamentosSimulado } from './lancamentos'
import { lotesSimulado } from './lotes'
import { pixSimulado } from './pix'
import { transferenciasSimulado } from './transferencias'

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

const linhaPlanilha = {
  numero: 1,
  nome: 'Papelaria Vale da Lua',
  documento: '11.222.333/0001-81',
  banco: '001',
  agencia: '0002',
  conta: '35310-3',
  tipo: 'TED',
  valor: 100.15,
  data: '2026-12-13',
  descricao: 'Pagamento de material',
} satisfies LinhaLote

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

  it('aprova a contratação de crédito e deixa a liberação a cargo do contrato', async () => {
    const saldoAntes = saldoAtual(conta)
    const id = 'credito-p10d'
    await aprovacoesSimulado.enfileirar({
      conta,
      pendencia: {
        id,
        tipo: 'Crédito',
        descricao: 'Contratação de Capital de giro',
        valor: 55_000,
        lancamento: {
          data: new Date().toISOString(),
          canal: 'Crédito',
          tipo: 'Liberação de crédito · Capital de giro',
          contraparte: 'Crédito empresarial',
          valor: 54_791,
          origem: { modulo: 'credito', id },
        },
      },
    })

    await expect(aprovacoesSimulado.aprovarEmLote({ conta, ids: [id] })).resolves.toEqual([
      expect.objectContaining({ id, status: 'aprovada' }),
    ])
    await expect(
      lancamentosSimulado.obter({ conta, id: idLancamentoAprovacao(id) }),
    ).rejects.toMatchObject({ codigo: 'nao-encontrado' })
    expect(saldoAtual(conta)).toBe(saldoAntes)
  })

  it('H7.7-d aprova uma pendência de planilha e registra cada linha uma só vez', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const instante = new Date('2026-12-13T23:55:00-03:00')
    vi.setSystemTime(instante)
    try {
      const saldoAntes = saldoAtual(conta)
      const pedidoLote = {
        conta,
        solicitacaoId: 'planilha-p05',
        nomeArquivo: 'fornecedores.csv',
        linhas: [
          linhaPlanilha,
          { ...linhaPlanilha, numero: 3, tipo: 'Pix', valor: 72.2, data: '2026-12-14' } as const,
        ],
      }
      const [lote, repetido] = await Promise.all([
        lotesSimulado.enviar(pedidoLote),
        lotesSimulado.enviar(pedidoLote),
      ])
      expect(repetido).toEqual(lote)
      expect(lote).toMatchObject({ situacao: 'aguardando-aprovacao', valorTotal: 172.35 })
      const pendencias = await aprovacoesSimulado.listar({
        conta,
        status: 'pendente',
        tipo: 'Lote',
      })
      expect(pendencias.itens.filter(({ id }) => id === lote.id)).toEqual([
        expect.objectContaining({
          itens: [
            expect.objectContaining({
              numero: 1,
              documento: linhaPlanilha.documento,
              canal: 'TED',
            }),
            expect.objectContaining({ numero: 3, canal: 'Pix', valor: -72.2 }),
          ],
        }),
      ])
      expect(saldoAtual(conta)).toBe(saldoAntes)

      const aprovar = { conta, ids: [lote.id] }
      await expect(aprovacoesSimulado.aprovarEmLote(aprovar)).resolves.toHaveLength(1)
      await expect(aprovacoesSimulado.aprovarEmLote(aprovar)).resolves.toEqual([])
      const prefixo = idLancamentoAprovacao(lote.id)
      expect(lerLancamentos(conta).filter((item) => item.origem?.id === lote.id)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: `${prefixo}-1`,
            status: 'efetivado',
            data: instante.toISOString(),
            valor: -100.15,
          }),
          expect.objectContaining({
            id: `${prefixo}-2`,
            status: 'futuro',
            data: '2026-12-14',
            valor: -72.2,
          }),
        ]),
      )
      expect(saldoAtual(conta)).toBeCloseTo(saldoAntes - 100.15, 2)
      await expect(lotesSimulado.listar({ conta })).resolves.toContainEqual(
        expect.objectContaining({
          id: lote.id,
          situacao: 'processado',
          linhas: [
            expect.objectContaining({ numero: 1, situacao: 'efetivado' }),
            expect.objectContaining({ numero: 3, situacao: 'agendado' }),
          ],
        }),
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it('H7.7-d verifica o saldo pelo total selecionado e permite reprovar sem débito', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-13T15:00:00-03:00'))
    try {
      const pequena = 'atelie-verde'
      const saldoAntes = saldoAtual(pequena)
      const enviar = (solicitacaoId: string, data: string) =>
        lotesSimulado.enviar({
          conta: pequena,
          solicitacaoId,
          nomeArquivo: 'folha.csv',
          linhas: [{ ...linhaPlanilha, data, valor: 10_000 }],
        })
      const primeiro = await enviar('folha-hoje', '2026-12-13')
      const segundo = await enviar('folha-futura', '2026-12-14')
      const ids = [primeiro.id, segundo.id]
      await expect(aprovacoesSimulado.aprovarEmLote({ conta: pequena, ids })).rejects.toMatchObject(
        { codigo: 'limite' },
      )
      expect(lerLancamentos(pequena).filter((item) => item.origem?.modulo === 'lotes')).toEqual([])
      expect(saldoAtual(pequena)).toBe(saldoAntes)
      await expect(
        aprovacoesSimulado.listar({ conta: pequena, status: 'pendente', tipo: 'Lote' }),
      ).resolves.toMatchObject({ total: 2 })

      const motivo = 'Data do pagamento mudou.'
      await aprovacoesSimulado.reprovar({ conta: pequena, ids: [segundo.id], motivo })
      await expect(lotesSimulado.listar({ conta: pequena })).resolves.toContainEqual(
        expect.objectContaining({
          id: segundo.id,
          situacao: 'reprovado',
          motivoReprovacao: motivo,
        }),
      )
      expect(saldoAtual(pequena)).toBe(saldoAntes)
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    ['listar', () => aprovacoesSimulado.listar({ conta, tamanho: 0 })],
    [
      'enfileirar',
      () => aprovacoesSimulado.enfileirar({ conta, pendencia: { ...pedido, valor: -1 } }),
    ],
    ['aprovarEmLote', () => aprovacoesSimulado.aprovarEmLote({ conta, ids: [] })],
    ['reprovar', () => aprovacoesSimulado.reprovar({ conta, ids: ['pendencia-1'], motivo: ' ' })],
    [
      'reprovar',
      () => aprovacoesSimulado.reprovar({ conta, ids: ['pendencia-1'], motivo: 'a'.repeat(141) }),
    ],
  ] as const)('%s rejeita entradas inválidas', async (_metodo, executar) => {
    const resposta = executar()
    await expect(resposta).rejects.toBeInstanceOf(ErroServico)
    await expect(resposta).rejects.toMatchObject({ codigo: 'validacao' })
  })

  it('credita a TEF do grupo no destino e debita a origem uma única vez', async () => {
    const destinoContaId = 'nova-rota'
    const origemAntes = saldoAtual(conta)
    const destinoAntes = saldoAtual(destinoContaId)
    const { destino, contaId } = await transferenciasSimulado.consultarTitular({
      conta,
      agencia: '0001',
      numero: '23456-7',
    })
    const id = 'tef-grupo-p06'
    const valor = 50_001
    await expect(
      transferenciasSimulado.confirmar({
        id,
        conta,
        destino,
        destinoContaId: contaId,
        canal: 'TEF',
        valor,
        finalidade: 'Transferência entre contas',
        data: new Date().toISOString(),
        agendada: false,
      }),
    ).resolves.toEqual({ tipo: 'aprovacao', id })
    await expect(
      aprovacoesSimulado.listar({ conta, status: 'pendente', tipo: 'TEF' }),
    ).resolves.toMatchObject({
      itens: expect.arrayContaining([expect.objectContaining({ id, destinoContaId })]),
    })
    expect(saldoAtual(conta)).toBe(origemAntes)
    expect(saldoAtual(destinoContaId)).toBe(destinoAntes)

    const concorre = await Promise.all([
      aprovacoesSimulado.aprovarEmLote({ conta, ids: [id] }),
      aprovacoesSimulado.aprovarEmLote({ conta, ids: [id, id] }),
    ])
    expect(concorre.flat()).toHaveLength(1)
    const lancamento = idLancamentoAprovacao(id)
    for (const [idConta, montante] of [
      [conta, -valor],
      [destinoContaId, valor],
    ] as const) {
      expect(lerLancamentos(idConta).filter((item) => item.id === lancamento)).toEqual([
        expect.objectContaining({ status: 'efetivado', canal: 'TEF', valor: montante }),
      ])
    }
    expect(saldoAtual(conta)).toBeCloseTo(origemAntes - valor, 2)
    expect(saldoAtual(destinoContaId)).toBeCloseTo(destinoAntes + valor, 2)
  })

  it('mantém a data original de uma TED aprovada antes do agendamento', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-11T15:00:00-03:00'))
    try {
      const saldo = saldoAtual(conta)
      const id = 'ted-agendada-p06'
      const data = '2026-12-14'
      await expect(
        transferenciasSimulado.confirmar({
          conta,
          id,
          data,
          canal: 'TED',
          valor: 50_001,
          finalidade: 'Pagamento agendado',
          agendada: true,
          destino: {
            banco: '001',
            agencia: '0002',
            conta: '35310-3',
            nome: 'Papelaria Vale da Lua',
            documento: '11.222.333/0001-81',
            tipoConta: 'corrente',
          },
        }),
      ).resolves.toEqual({ tipo: 'aprovacao', id })
      const [aprovada] = await aprovacoesSimulado.aprovarEmLote({ conta, ids: [id] })
      expect(aprovada).toMatchObject({ agendada: true, lancamento: { data } })
      await expect(
        lancamentosSimulado.obter({ conta, id: idLancamentoAprovacao(id) }),
      ).resolves.toMatchObject({
        data,
        status: 'futuro',
        valor: -50_001,
      })
      expect(saldoAtual(conta)).toBe(saldo)
    } finally {
      vi.useRealTimers()
    }
  })

  it('registra a devolução no Extrato Pix e deduz o disponível e o saldo uma vez', async () => {
    const recebimentoId = 'm2'
    const valor = 1_200
    const motivo = 'Pagamento em duplicidade.'
    const saldo = saldoAtual(conta)
    const { disponivel } = await pixSimulado.disponivelParaDevolucao({
      conta,
      transacaoId: recebimentoId,
    })
    const pendencia = await aprovacoesSimulado.enfileirar({
      conta,
      pendencia: {
        ...pedido,
        tipo: 'Pix',
        valor,
        devolucaoPix: { recebimentoId, motivo },
        lancamento: { ...pedido.lancamento, tipo: 'Pix devolvido', canal: 'Pix', valor: -valor },
      },
    })
    const ids = [pendencia.id]
    expect(pendencia.devolucaoPix).toEqual({ recebimentoId, motivo })
    await aprovacoesSimulado.aprovarEmLote({ conta, ids })
    await expect(aprovacoesSimulado.aprovarEmLote({ conta, ids })).resolves.toEqual([])
    const id = idLancamentoAprovacao(pendencia.id)
    expect(lerPixSalvo(conta)?.transacoes.filter((item) => item.id === id)).toEqual([
      expect.objectContaining({
        tipo: 'devolucao',
        devolucaoDe: recebimentoId,
        valor,
        descricao: motivo,
      }),
    ])
    expect(lerLancamentos(conta).filter((item) => item.id === id)).toEqual([
      expect.objectContaining({ canal: 'Pix', tipo: 'Devolução Pix', valor: -valor }),
    ])
    await expect(
      pixSimulado.disponivelParaDevolucao({ conta, transacaoId: recebimentoId }),
    ).resolves.toEqual({
      disponivel: disponivel - valor,
    })
    expect(saldoAtual(conta)).toBeCloseTo(saldo - valor, 2)
  })
})
