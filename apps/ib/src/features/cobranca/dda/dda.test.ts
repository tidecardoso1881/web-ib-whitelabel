import { afterEach, describe, expect, it } from 'vitest'
import type { BoletoDda } from '@/servicos/contratos/dda'
import { armazenamentoSimulado } from '@/servicos/http'
import { ddaSimulado } from '@/servicos/simulado/dda'
import { lancamentosSimulado } from '@/servicos/simulado/lancamentos'
import { filtrarBoletosDda, podePagarDda, valorBoletosDda } from './dda'

const primeiro: BoletoDda = {
  id: 'primeiro',
  beneficiario: 'Gráfica Nuvem de Linho',
  vencimento: '2026-12-14',
  valor: 12.14,
  situacao: 'vence-hoje',
}

const segundo: BoletoDda = {
  id: 'segundo',
  beneficiario: 'Tecidos Campo Sereno',
  vencimento: '2026-12-15',
  valor: 20.09,
  situacao: 'a-vencer',
}

describe('DDA', () => {
  it('combina período inclusivo, situação e busca sem acentos', () => {
    const inicio = new Date(2026, 11, 14)
    const fim = new Date(2026, 11, 15)
    const boletos = [primeiro, segundo]
    expect(filtrarBoletosDda(boletos, { inicio, fim }, '')).toEqual(boletos)
    expect(filtrarBoletosDda(boletos, { inicio: fim }, '')).toEqual([segundo])
    expect(filtrarBoletosDda(boletos, { fim: inicio }, '')).toEqual([primeiro])
    expect(filtrarBoletosDda(boletos, { inicio, fim, situacao: 'a-vencer' }, 'tecidos')).toEqual([
      segundo,
    ])
    expect(
      filtrarBoletosDda(boletos, { inicio, fim, situacao: 'vence-hoje' }, ' GRAFICA '),
    ).toEqual([primeiro])
  })

  it('soma centavos e deixa pagos e pendentes fora da seleção', () => {
    expect(valorBoletosDda([primeiro, segundo])).toBe(32.23)
    expect(podePagarDda(primeiro)).toBe(true)
    expect(podePagarDda({ ...primeiro, situacao: 'pago' })).toBe(false)
    expect(podePagarDda({ ...primeiro, situacao: 'em-aprovacao' })).toBe(false)
  })
})

describe('Pagamento direto no DDA', () => {
  const conta = 'atlas'

  afterEach(() => {
    armazenamentoSimulado().set(`ib:lancamentos:${conta}`, null)
    armazenamentoSimulado().set(`ib:dda:${conta}`, null)
  })

  it.each([
    { ids: ['dda-1'], saldo: 1240.49, total: '1.240,50' },
    { ids: ['dda-1', 'dda-2'], saldo: 3990.49, total: '3.990,50' },
  ])('recusa o pagamento de R$ $total quando falta um centavo', async ({ ids, saldo, total }) => {
    const { saldo: saldoInicial } = await lancamentosSimulado.saldo({ conta })
    await lancamentosSimulado.registrar({
      conta,
      lancamento: {
        id: 'debito-anterior',
        data: '2026-12-14',
        canal: 'TED',
        tipo: 'Transferência enviada',
        contraparte: 'Estúdio Pedra de Luz',
        valor: saldo - saldoInicial,
        status: 'efetivado',
      },
    })
    const boletosAntes = await ddaSimulado.listar({ conta })

    await expect(ddaSimulado.pagar({ conta, ids })).rejects.toMatchObject({
      codigo: 'limite',
      message: `Saldo insuficiente: o total é R$\u00a0${total} e o saldo da conta não cobre.`,
    })

    await expect(lancamentosSimulado.saldo({ conta })).resolves.toEqual({ saldo })
    await expect(
      lancamentosSimulado.listar({ conta, tipo: 'Pagamento de boleto DDA' }),
    ).resolves.toMatchObject({ itens: [] })
    expect(await ddaSimulado.listar({ conta })).toEqual(boletosAntes)
  })
})
