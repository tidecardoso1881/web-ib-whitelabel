import { addDays, formatISO, parseISO } from 'date-fns'
import { z } from 'zod'
import { enfileirar, lerAprovacoes } from '@/demo/aprovacoes'
import { saldoAtual } from '@/demo/lancamentos'
import { registrarLancamento, registros } from '@/demo/lancamentosRegistros'
import { cabeNoLimite, excedeAlcada } from '@/demo/limites'
import { criarLojaConta } from '@/demo/lojaConta'
import { contaSchema } from '@ib/contratos/comum'
import { boletoDdaSchema, pagarDdaSchema, type BoletoDda, type DdaServico } from '@ib/contratos/dda'
import { armazenamentoSimulado, ErroServico } from '../http'
import { executarSimulado, exigirConta } from './comum'

const dominio = 'dda'
const chave = (conta: string) => `ib:${dominio}:${conta}`
const diaBancario = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' })
const listaSchema = z.array(boletoDdaSchema)
const exemplos: [beneficiario: string, valor: number, dias: number, pago?: boolean][] = [
  ['Oficina Horizonte de Cedro', 1240.5, 3],
  ['Tecidos Campo Sereno', 2750, 7],
  ['Equipamentos Serra Azul', 59_800, 12],
  ['Distribuidora Vale de Sal', 398.7, 0],
  ['Papelaria Ramo do Norte', 190.8, -5],
  ['Gráfica Nuvem de Linho', 810.5, -2],
  ['Café Vento do Campo', 250, -9, true],
  ['Bazar Poente Dourado', 430.25, -13, true],
]

const loja = criarLojaConta(dominio, () => {
  const hoje = parseISO(diaBancario.format(new Date()))
  return exemplos.map(([beneficiario, valor, dias, pago], indice) => ({
    id: `dda-${indice + 1}`,
    beneficiario,
    valor,
    vencimento: formatISO(addDays(hoje, dias), { representation: 'date' }),
    pago,
  }))
})

function lerBoletos(conta: string) {
  exigirConta(conta)
  const boletos = loja.ler(conta) ?? []
  if (armazenamentoSimulado().get(chave(conta)) === null) loja.gravar(conta, boletos)
  const hoje = diaBancario.format(new Date())
  const lancamentos = registros.ler(conta) ?? []
  const pendencias = lerAprovacoes(conta).filter((p) => p.lancamento.origem?.modulo === dominio)
  const itens = boletos.map(({ pago, ...boleto }): BoletoDda => {
    const lancamento = lancamentos.find(
      (l) => l.origem?.modulo === dominio && l.origem.id === boleto.id && l.status === 'efetivado',
    )
    if (pago || lancamento) return { ...boleto, situacao: 'pago', lancamentoId: lancamento?.id }
    if (pendencias.some((p) => p.lancamento.origem?.id === boleto.id && p.status === 'pendente')) {
      return { ...boleto, situacao: 'em-aprovacao' }
    }
    if (boleto.vencimento < hoje) return { ...boleto, situacao: 'vencido' }
    return { ...boleto, situacao: boleto.vencimento === hoje ? 'vence-hoje' : 'a-vencer' }
  })
  return { itens, pendencias }
}

function pagarBoletos({ conta, ids }: z.infer<typeof pagarDdaSchema>) {
  const { itens, pendencias } = lerBoletos(conta)
  const selecao = new Set(ids)
  const selecionados = itens.filter(({ id }) => selecao.has(id))
  if (selecionados.length !== selecao.size) {
    throw new ErroServico('nao-encontrado', 'Um boleto selecionado não está disponível no DDA.')
  }

  const abertos = selecionados.filter(
    ({ situacao }) => situacao !== 'pago' && situacao !== 'em-aprovacao',
  )
  if (abertos.length === 0) return selecionados

  const total = abertos.reduce((soma, { valor }) => soma + Math.round(valor * 100), 0) / 100
  const enviarParaAprovacao = excedeAlcada(total) || !cabeNoLimite(conta, 'Boleto', total)
  if (!enviarParaAprovacao && saldoAtual(conta) < total) {
    const totalEmReais = total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    throw new ErroServico(
      'limite',
      `Saldo insuficiente: o total é ${totalEmReais} e o saldo da conta não cobre.`,
    )
  }
  const data = new Date().toISOString()

  for (const boleto of abertos) {
    const lancamento = {
      data,
      canal: 'Boleto' as const,
      tipo: 'Pagamento de boleto DDA',
      contraparte: boleto.beneficiario,
      valor: -boleto.valor,
      origem: { modulo: dominio, id: boleto.id },
    }
    if (enviarParaAprovacao) {
      const tentativas = pendencias.filter((p) => p.lancamento.origem?.id === boleto.id).length
      enfileirar(conta, {
        id: `pagamento-${boleto.id}-${tentativas + 1}`,
        tipo: 'Boleto',
        descricao: `Pagamento de boleto DDA · ${boleto.beneficiario}`,
        valor: boleto.valor,
        lancamento,
      })
    } else {
      registrarLancamento(conta, {
        ...lancamento,
        id: `pagamento-${boleto.id}`,
        status: 'efetivado',
      })
    }
  }
  return lerBoletos(conta).itens.filter(({ id }) => selecao.has(id))
}

export const ddaSimulado: DdaServico = {
  listar: (entrada) =>
    executarSimulado(
      dominio,
      contaSchema,
      listaSchema,
      entrada,
      ({ conta }) => lerBoletos(conta).itens,
    ),
  pagar: (entrada) => {
    const pagar = () =>
      executarSimulado(dominio, pagarDdaSchema, listaSchema, entrada, pagarBoletos)
    return globalThis.navigator?.locks
      ? navigator.locks.request(chave(entrada.conta), pagar)
      : pagar()
  },
}
