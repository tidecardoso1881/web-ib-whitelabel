// @vitest-environment jsdom
import { addDays, format } from 'date-fns'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  gerarCodigoConvenio,
  gerarLinhaBoleto,
} from '@/features/transferencias/pagar/comum/codigoPagamento'
import { servicos } from '@/servicos'
import type { EntradaPagamento } from '@ib/contratos/pagamentos'

const conta = 'atlas'
const dia = (dias = 0) => format(addDays(new Date(), dias), 'yyyy-MM-dd')

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

function pedido(
  id: string,
  codigo: string,
  opcoes: Partial<Pick<EntradaPagamento, 'data' | 'agendada'>> = {},
): EntradaPagamento {
  return {
    conta,
    id,
    origem: { tipo: 'codigo', codigo },
    data: dia(),
    agendada: false,
    ...opcoes,
  }
}

describe('Serviço de pagamentos', () => {
  it('H7.4-f oferece 3 boletos de exemplo, um deles vencido, e todos são lidos', async () => {
    const exemplos = await servicos.pagamentos.exemplos({ conta, tipo: 'boleto' })
    expect(exemplos).toHaveLength(3)
    const lidos = await Promise.all(
      exemplos.map((e) => servicos.pagamentos.consultarCodigo({ conta, codigo: e.codigo })),
    )
    expect(lidos.map((l) => l.vencido)).toEqual([false, false, true])
    const vencido = lidos[2]
    expect(vencido.multa).toBeGreaterThan(0)
    expect(vencido.total).toBe(
      Math.round((vencido.valor + vencido.multa + vencido.juros) * 100) / 100,
    )
  })

  it('H7.4-b recusa linha com dígito errado ou incompleta, com mensagem clara', async () => {
    const linha = gerarLinhaBoleto(1001, '7', dia(10), 100)
    const errada = linha.slice(0, 46) + String((Number(linha[46]) + 1) % 10)
    await expect(
      servicos.pagamentos.consultarCodigo({ conta, codigo: errada }),
    ).rejects.toMatchObject({
      codigo: 'validacao',
      mensagem: 'Confira a linha digitável: o dígito verificador não confere',
    })
    await expect(
      servicos.pagamentos.consultarCodigo({ conta, codigo: linha.slice(0, 30) }),
    ).rejects.toMatchObject({ codigo: 'validacao' })
  })

  it('H7.4-c pagar hoje lança um débito efetivado e baixa o saldo; repetir não duplica', async () => {
    const antes = (await servicos.lancamentos.saldo({ conta })).saldo
    const codigo = gerarLinhaBoleto(1001, '8', dia(5), 250.75)
    const resultado = await servicos.pagamentos.confirmar(pedido('pag-hoje', codigo))
    expect(resultado.tipo).toBe('registrada')
    if (resultado.tipo !== 'registrada') return
    expect(resultado.lancamento).toMatchObject({
      canal: 'Boleto',
      valor: -250.75,
      status: 'efetivado',
    })
    expect((await servicos.lancamentos.saldo({ conta })).saldo).toBeCloseTo(antes - 250.75, 2)
    const repetido = await servicos.pagamentos.confirmar(pedido('pag-hoje', codigo))
    expect(repetido).toEqual(resultado)
    expect((await servicos.lancamentos.saldo({ conta })).saldo).toBeCloseTo(antes - 250.75, 2)
  })

  it('H7.4-c agendar até o vencimento vira lançamento futuro; fora da janela é recusado', async () => {
    const codigo = gerarLinhaBoleto(1001, '9', dia(10), 90)
    const antes = (await servicos.lancamentos.saldo({ conta })).saldo
    const ok = await servicos.pagamentos.confirmar(
      pedido('pag-agendado', codigo, { data: dia(4), agendada: true }),
    )
    expect(ok.tipo === 'registrada' && ok.lancamento.status).toBe('futuro')
    expect((await servicos.lancamentos.saldo({ conta })).saldo).toBe(antes)
    for (const [id, data] of [
      ['pag-depois', dia(11)],
      ['pag-hoje-agendado', dia(0)],
    ] as const) {
      await expect(
        servicos.pagamentos.confirmar(pedido(id, codigo, { data, agendada: true })),
      ).rejects.toMatchObject({ codigo: 'validacao' })
    }
  })

  it('H7.4-d acima da alçada vai para Aprovações como Boleto e só lança quando aprovada', async () => {
    const codigo = gerarLinhaBoleto(1001, '10', dia(8), 60_000)
    const antes = (await servicos.lancamentos.saldo({ conta })).saldo
    const resultado = await servicos.pagamentos.confirmar(pedido('pag-alcada', codigo))
    expect(resultado).toEqual({ tipo: 'aprovacao', id: 'pag-alcada' })
    expect((await servicos.lancamentos.saldo({ conta })).saldo).toBe(antes)
    const pendencias = await servicos.aprovacoes.listar({ conta, tipo: 'Boleto' })
    expect(pendencias.itens.some((p) => p.id === 'pag-alcada' && p.valor === 60_000)).toBe(true)
    await servicos.aprovacoes.aprovarEmLote({ conta, ids: ['pag-alcada'] })
    const depois = await servicos.lancamentos.listar({ conta, canal: 'Boleto', tamanho: 100 })
    expect(depois.itens.find((l) => l.valor === -60_000)).toMatchObject({ canal: 'Boleto' })
    expect((await servicos.lancamentos.saldo({ conta })).saldo).toBeCloseTo(antes - 60_000, 2)
  })

  it('H7.4-e saldo insuficiente recusa e não lança nada', async () => {
    const { saldo } = await servicos.lancamentos.saldo({ conta })
    await servicos.lancamentos.registrar({
      conta,
      lancamento: {
        data: new Date().toISOString(),
        canal: 'TED',
        tipo: 'TED enviada',
        contraparte: 'Teste de saldo',
        valor: -(saldo - 100),
        status: 'efetivado',
      },
    })
    const codigo = gerarLinhaBoleto(1001, '11', dia(8), 500)
    await expect(
      servicos.pagamentos.confirmar(pedido('pag-sem-saldo', codigo)),
    ).rejects.toMatchObject({
      mensagem: expect.stringContaining('Saldo insuficiente'),
    })
    expect((await servicos.lancamentos.saldo({ conta })).saldo).toBeCloseTo(100, 2)
  })

  it('H7.5 paga convênio e DARF pelo mesmo fluxo', async () => {
    const energia = gerarCodigoConvenio(3, dia(6), 312.4, '556677')
    const lido = await servicos.pagamentos.consultarCodigo({ conta, codigo: energia })
    expect(lido).toMatchObject({ tipo: 'convenio', beneficiario: 'Energia Exemplo S.A.' })
    const pago = await servicos.pagamentos.confirmar(pedido('pag-convenio', energia))
    expect(pago.tipo === 'registrada' && pago.lancamento).toMatchObject({
      canal: 'Convênio',
      tipo: 'Pagamento de Energia',
      valor: -312.4,
    })

    const darf = {
      receita: '0561',
      periodo: '2026-11',
      cnpj: '11.222.333/0001-81',
      principal: 1000,
    }
    const documento = await servicos.pagamentos.calcularDarf({ conta, darf })
    expect(documento).toMatchObject({ tipo: 'darf', vencimento: '2026-12-20' })
    const darfPago = await servicos.pagamentos.confirmar({
      conta,
      id: 'pag-darf',
      origem: { tipo: 'darf', darf },
      data: dia(),
      agendada: false,
    })
    expect(darfPago.tipo === 'registrada' && darfPago.lancamento.valor).toBe(-documento.total)
  })
})
