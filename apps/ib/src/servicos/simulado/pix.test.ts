// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { lerLimites } from '@/demo/limites'
import { resetPix } from '@/demo/pix'
import {
  chaveRemovidaSchema,
  disponivelDevolucaoPixSchema,
  listaChavesPixSchema,
  paginaAgendadosPixSchema,
  paginaCobrancasPixSchema,
  pixAgendamentoSchema,
  pixChaveSchema,
  pixCobrancaSchema,
  pixTransacaoSchema,
} from '@ib/contratos/pix'
import { ErroServico } from '../http'
import '../web'
import { pixSimulado } from './pix'

const conta = 'atlas'
const destinatario = { tipo: 'email', valor: 'pix@oficina-valedocedro.exemplo.com.br' } as const
const agendamento = {
  contatoNome: 'Oficina Vale do Cedro',
  chave: destinatario,
  valor: 125.35,
  data: '2099-07-21',
  recorrencia: 'mensal',
  ate: '2099-10-21',
} as const

beforeEach(() => {
  localStorage.clear()
  resetPix(conta)
})

describe('Serviço Pix', () => {
  it('lista, cadastra e remove chaves da conta', async () => {
    const antes = listaChavesPixSchema.parse(await pixSimulado.listarChaves({ conta }))
    const chave = pixChaveSchema.parse(await pixSimulado.cadastrarChave({ conta, ...destinatario }))
    expect(chave).toMatchObject(destinatario)
    await expect(pixSimulado.listarChaves({ conta })).resolves.toEqual([...antes, chave])
    expect(
      chaveRemovidaSchema.parse(await pixSimulado.removerChave({ conta, chaveId: chave.id })),
    ).toEqual({ id: chave.id })
    await expect(pixSimulado.listarChaves({ conta })).resolves.toEqual(antes)
  })

  it('cria cobrança com chave ativa e lista cobranças abertas com paginação', async () => {
    const cobranca = pixCobrancaSchema.parse(
      await pixSimulado.cobrar({ conta, chaveId: 'k1', valor: 82.5, descricao: 'Pedido do mês' }),
    )
    expect(cobranca).toMatchObject({ status: 'aberta', valor: 82.5 })
    const pagina = paginaCobrancasPixSchema.parse(
      await pixSimulado.listarCobrancas({ conta, status: 'aberta', tamanho: 1 }),
    )
    expect(pagina.itens).toEqual([cobranca])
    expect(pagina.total).toBeGreaterThan(pagina.itens.length)
  })

  it('paga um Pix válido e recusa pagamentos acima do limite disponível', async () => {
    const destino = { via: 'chave', chave: destinatario } as const
    const enviado = pixTransacaoSchema.parse(
      await pixSimulado.pagar({ conta, destino, valor: 17.1 }),
    )
    expect(enviado).toMatchObject({ direcao: 'enviado', status: 'concluido', valor: 17.1 })
    const disponivel = lerLimites(conta)?.tipos.Pix.pj.disponivel ?? 0
    await expect(
      pixSimulado.pagar({ conta, destino, valor: disponivel + 1 }),
    ).rejects.toMatchObject({
      codigo: 'limite',
    })
  })

  it('cadastra, lista, modifica e cancela agendamentos sem duplicar o cancelamento', async () => {
    const antes = pixAgendamentoSchema.parse(await pixSimulado.agendar({ conta, agendamento }))
    const pagina = paginaAgendadosPixSchema.parse(
      await pixSimulado.listarAgendados({ conta, status: 'ativo' }),
    )
    expect(pagina.itens).toContainEqual(antes)
    const depois = pixAgendamentoSchema.parse(
      await pixSimulado.atualizarAgendamento({
        conta,
        agendamentoId: antes.id,
        alteracoes: { valor: 53.5, ate: null },
      }),
    )
    expect(depois).toMatchObject({ id: antes.id, valor: 53.5, status: 'ativo' })
    expect(depois.ate).toBeUndefined()
    const cancelado = pixAgendamentoSchema.parse(
      await pixSimulado.cancelarAgendamento({ conta, agendamentoId: depois.id }),
    )
    expect(cancelado).toMatchObject({ id: antes.id, status: 'cancelado' })
    await expect(
      pixSimulado.cancelarAgendamento({ conta, agendamentoId: depois.id }),
    ).resolves.toEqual(cancelado)
  })

  it('devolve parte de um Pix recebido e recalcula o disponível para devolução', async () => {
    const entrada = { conta, transacaoId: 't1' }
    const { disponivel } = disponivelDevolucaoPixSchema.parse(
      await pixSimulado.disponivelParaDevolucao(entrada),
    )
    expect(disponivel).toBeGreaterThan(50)
    const devolvido = pixTransacaoSchema.parse(
      await pixSimulado.devolver({ ...entrada, valor: 50, motivo: 'Pagamento em duplicidade' }),
    )
    expect(devolvido).toMatchObject({ valor: 50, tipo: 'devolucao', devolucaoDe: 't1' })
    await expect(pixSimulado.disponivelParaDevolucao(entrada)).resolves.toEqual({
      disponivel: disponivel - 50,
    })
  })

  it.each([
    ['listarChaves', () => pixSimulado.listarChaves({ conta: '' })],
    [
      'cadastrarChave',
      () => pixSimulado.cadastrarChave({ conta, tipo: 'email', valor: 'invalido' }),
    ],
    ['removerChave', () => pixSimulado.removerChave({ conta, chaveId: '' })],
    ['listarCobrancas', () => pixSimulado.listarCobrancas({ conta, pagina: 0 })],
    ['cobrar', () => pixSimulado.cobrar({ conta, chaveId: 'k1', valor: -8 })],
    [
      'pagar',
      () => pixSimulado.pagar({ conta, destino: { via: 'codigo', payload: 'inválido' }, valor: 4 }),
    ],
    ['listarAgendados', () => pixSimulado.listarAgendados({ conta, tamanho: 0 })],
    [
      'agendar',
      () => pixSimulado.agendar({ conta, agendamento: { ...agendamento, data: '2099-02-30' } }),
    ],
    [
      'atualizarAgendamento',
      () => pixSimulado.atualizarAgendamento({ conta, agendamentoId: 'a1', alteracoes: {} }),
    ],
    ['cancelarAgendamento', () => pixSimulado.cancelarAgendamento({ conta, agendamentoId: '' })],
    [
      'disponivelParaDevolucao',
      () => pixSimulado.disponivelParaDevolucao({ conta, transacaoId: '' }),
    ],
    [
      'devolver',
      () => pixSimulado.devolver({ conta, transacaoId: 't1', valor: 123.456, motivo: 'Correção' }),
    ],
  ] satisfies [string, () => Promise<unknown>][])(
    '%s rejeita entrada inválida com ErroServico',
    async (_, executar) => {
      const resultado = executar()
      await expect(resultado).rejects.toBeInstanceOf(ErroServico)
      await expect(resultado).rejects.toMatchObject({ codigo: 'validacao' })
    },
  )
})
