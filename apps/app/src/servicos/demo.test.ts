import { isValidCnpj } from '@ib/contratos/chavePix'
import { listaContasSchema } from '@ib/contratos/contas'
import { isValidCpf } from '@ib/contratos/cpf'
import { favorecidoSchema } from '@ib/contratos/favorecidos'
import { lancamentoSchema } from '@ib/contratos/lancamentos'
import { pixChaveSchema } from '@ib/contratos/pix'
import { confirmarTransferenciaSchema } from '@ib/contratos/transferencias'
import { describe, expect, it } from 'vitest'
import { fechamentos } from '../extrato/regras'
import { fluxo } from '../pix/regras'
import { clienteDemo, criarDemo } from './demo'

// 18/12/2026, 12h30 em São Paulo.
const relogio = () => new Date('2026-12-18T15:30:00Z')
const hoje = '2026-12-18'
const alvo = criarDemo(relogio).listarContas()[1]

describe('dados fictícios', () => {
  const demo = criarDemo(relogio)
  const atlas = demo.entrar()
  const lancamentos = demo.movimentos(atlas.id)

  it('passam nos schemas de @ib/contratos', () => {
    const contas = demo.listarContas()
    expect(listaContasSchema.safeParse({ itens: contas }).success).toBe(true)
    for (const conta of contas) {
      for (const item of demo.movimentos(conta.id))
        expect(lancamentoSchema.safeParse(item).success).toBe(true)
      for (const chave of demo.chavesPix(conta.id))
        expect(pixChaveSchema.safeParse(chave).success).toBe(true)
      expect(isValidCnpj(conta.cnpj)).toBe(true)
    }
    for (const contato of demo.contatos) {
      expect(favorecidoSchema.safeParse(contato).success).toBe(true)
      expect(
        contato.documento.length === 14
          ? isValidCpf(contato.documento)
          : isValidCnpj(contato.documento),
      ).toBe(true)
    }
  })

  it('entram pela empresa Atlas e trazem pessoas inventadas', () => {
    expect(atlas).toMatchObject({ id: 'atlas', razaoSocial: expect.stringContaining('Atlas') })
    expect(atlas.saldo).toBeGreaterThan(0)
    expect(demo.contatos.map((c) => c.nome)).toContain('Marina Duarte')
    expect(demo.chavesPix('atlas').map((c) => c.tipo)).toEqual(['cnpj', 'email', 'celular'])
  })

  it('cobrem 60 dias de lançamentos variados, do mais novo ao mais antigo', () => {
    const efetivados = lancamentos.filter((l) => l.status === 'efetivado')
    expect(efetivados[0].data.slice(0, 10)).toBe(hoje)
    // 18/12 menos 59 dias: o primeiro dia dos 60 (uma terça, com movimento garantido).
    expect(efetivados[efetivados.length - 1].data.slice(0, 10)).toBe('2026-10-20')
    expect(lancamentos.length).toBeGreaterThan(100)
    expect(new Set(lancamentos.map((l) => l.canal)).size).toBeGreaterThanOrEqual(7)
    expect(lancamentos.some((l) => l.valor > 0)).toBe(true)
    expect(lancamentos.some((l) => l.valor < 0)).toBe(true)
    expect(lancamentos.map((l) => l.status)).toEqual(
      expect.arrayContaining(['futuro', 'cancelado']),
    )
    expect(
      lancamentos.filter((l) => l.status === 'futuro').every((l) => l.data.slice(0, 10) > hoje),
    ).toBe(true)
    for (let i = 1; i < lancamentos.length; i++)
      expect(lancamentos[i - 1].data >= lancamentos[i].data).toBe(true)
    expect(new Set(lancamentos.map((l) => l.id)).size).toBe(lancamentos.length)
  })

  it('geram Pix recebidos e enviados nos últimos 7 dias, para o fluxo de caixa', () => {
    const semana = fluxo(lancamentos, 7, hoje)
    expect(semana.recebidos).toBeGreaterThan(0)
    expect(semana.enviados).toBeGreaterThan(0)
  })

  it('mantêm o saldo positivo em todos os fechamentos do extrato', () => {
    for (const conta of demo.listarContas()) {
      const itens = demo.movimentos(conta.id)
      for (const periodo of ['Diário', 'Mensal'] as const)
        expect(Math.min(...fechamentos(itens, conta.saldo, periodo).values())).toBeGreaterThan(0)
    }
  })

  it('são os mesmos a cada abertura no mesmo dia', () => {
    expect(criarDemo(relogio).movimentos('atlas')).toEqual(lancamentos)
  })
})

describe('cliente com a interface do BFF', () => {
  it('entra na primeira conta e lista os movimentos sem rede', async () => {
    const conta = await clienteDemo.entrar()
    expect(conta.id).toBe('atlas')
    const itens = await clienteDemo.movimentos(conta.id)
    expect(itens.length).toBeGreaterThan(100)
    const resumo = await clienteDemo.movimentos(conta.id, true)
    expect(resumo).toHaveLength(5)
    expect(resumo.every((l) => l.status === 'efetivado')).toBe(true)
  })

  it('recusa conta desconhecida com uma promessa rejeitada', async () => {
    await expect(clienteDemo.movimentos('inexistente')).rejects.toThrow('Conta não encontrada.')
  })
})

describe('Pix', () => {
  it('de R$ 50,00 debita o saldo, grava o lançamento e o extrato mostra', () => {
    const demo = criarDemo(relogio)
    const antes = demo.entrar().saldo
    const total = demo.movimentos('atlas').length
    const enviado = demo.enviarPix('atlas', 'Marina Duarte', 50, hoje, 'app-1')
    expect(enviado.saldo).toBe(Math.round((antes - 50) * 100) / 100)
    expect(demo.entrar().saldo).toBe(enviado.saldo)
    expect(demo.listarContas()[1].saldo).toBe(alvo.saldo)
    const itens = demo.movimentos('atlas')
    const novo = itens.find((l) => l.id === 'app-1')
    expect(novo).toEqual({
      id: 'app-1',
      data: `${hoje}T12:30:00-03:00`,
      canal: 'Pix',
      tipo: 'Pix enviado',
      contraparte: 'Marina Duarte',
      valor: -50,
      status: 'efetivado',
    })
    expect(itens).toHaveLength(total + 1)
    // Os agendados (data futura) vêm antes; entre os efetivados, o Pix novo é o primeiro.
    expect(itens.find((l) => l.status === 'efetivado')).toEqual(novo)
    expect(demo.movimentos('atlas', true)[0]).toEqual(novo)
    expect(fluxo(demo.movimentos('atlas'), 7, hoje).saidas).toBeGreaterThanOrEqual(50)
  })

  it('repetido com o mesmo identificador não debita duas vezes', () => {
    const demo = criarDemo(relogio)
    const antes = demo.entrar().saldo
    demo.enviarPix('atlas', 'Lucas Vale', 50, hoje, 'app-2')
    const repetido = demo.enviarPix('atlas', 'Lucas Vale', 50, hoje, 'app-2')
    expect(repetido.saldo).toBe(Math.round((antes - 50) * 100) / 100)
    expect(demo.movimentos('atlas').filter((l) => l.id === 'app-2')).toHaveLength(1)
  })

  it('acima do saldo ou com valor inválido é recusado e nada muda', () => {
    const demo = criarDemo(relogio)
    const { saldo } = demo.entrar()
    expect(() => demo.enviarPix('atlas', 'Lucas Vale', saldo + 0.01, hoje, 'app-3')).toThrow(
      'Saldo insuficiente.',
    )
    expect(() => demo.enviarPix('atlas', 'Lucas Vale', 0, hoje, 'app-4')).toThrow('valor positivo')
    expect(demo.entrar().saldo).toBe(saldo)
    expect(demo.movimentos('atlas').some((l) => l.id.startsWith('app-'))).toBe(false)
  })

  it('com data futura só agenda, sem mexer no saldo', () => {
    const demo = criarDemo(relogio)
    const { saldo } = demo.entrar()
    const { lancamento } = demo.enviarPix('atlas', 'Lucas Vale', 80, '2026-12-25', 'app-5')
    expect(lancamento).toMatchObject({ status: 'futuro', tipo: 'Pix agendado', valor: -80 })
    expect(demo.entrar().saldo).toBe(saldo)
  })

  it('o saldo continua o mesmo ao sair e entrar de novo', () => {
    const demo = criarDemo(relogio)
    demo.enviarPix('atlas', 'Marina Duarte', 50, hoje, 'app-6')
    expect(demo.entrar().saldo).toBe(demo.listarContas()[0].saldo)
  })
})

describe('transferência entre contas', () => {
  const pedido = (valor: number, id: string) =>
    confirmarTransferenciaSchema.parse({
      conta: 'atlas',
      id,
      data: hoje,
      valor,
      canal: 'TEF',
      agendada: false,
      finalidade: 'Transferência entre contas',
      destinoContaId: alvo.id,
      destino: {
        nome: alvo.razaoSocial,
        documento: alvo.cnpj,
        agencia: alvo.agencia,
        conta: alvo.conta,
        banco: '999',
        tipoConta: 'corrente',
      },
    })

  it('debita a origem, credita o destino e devolve o lançamento com valor negativo', () => {
    const demo = criarDemo(relogio)
    const [origem, destino] = demo.listarContas()
    const resultado = demo.transferir(pedido(1000, 'tef-1'))
    expect(resultado).toMatchObject({
      tipo: 'registrada',
      lancamento: { id: 'tef-1', valor: -1000, canal: 'TEF', status: 'efetivado' },
    })
    expect(demo.listarContas()[0].saldo).toBe(Math.round((origem.saldo - 1000) * 100) / 100)
    expect(demo.listarContas()[1].saldo).toBe(Math.round((destino.saldo + 1000) * 100) / 100)
    expect(demo.movimentos(destino.id).find((l) => l.id === 'tef-1-recebida')).toMatchObject({
      valor: 1000,
      tipo: 'Transferência recebida',
    })
  })

  it('repetida com o mesmo identificador não move o dinheiro de novo', () => {
    const demo = criarDemo(relogio)
    demo.transferir(pedido(1000, 'tef-2'))
    const saldo = demo.listarContas()[0].saldo
    demo.transferir(pedido(1000, 'tef-2'))
    expect(demo.listarContas()[0].saldo).toBe(saldo)
  })

  it('recusa saldo insuficiente e destino desconhecido', () => {
    const demo = criarDemo(relogio)
    expect(() => demo.transferir(pedido(demo.entrar().saldo + 1, 'tef-3'))).toThrow(
      'Saldo insuficiente.',
    )
    expect(() => demo.transferir({ ...pedido(10, 'tef-4'), destinoContaId: 'nao-existe' })).toThrow(
      'destino',
    )
  })
})
