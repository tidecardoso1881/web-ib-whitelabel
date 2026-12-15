import { dadosDaConta } from '@/demo/conta'
import { lerLancamentos, saldoAtual } from '@/demo/lancamentos'
import { demoUser, type DemoAccount } from '@/demo/usuarios'
import {
  consolidadoSchema,
  type Consolidado,
  type ContaConsolidada,
  type DiaPrevisto,
  type MulticontasServico,
} from '@ib/contratos/multicontas'
import { usuarioSchema } from '@ib/contratos/usuario'
import { executarSimulado } from './comum'
import { exigirUsuario } from './usuario'
import { diaLocal } from './lancamentos'

const dominio = 'multicontas'

/** Peso de cada um dos 7 próximos dias na previsão de recebimentos de cobrança (demonstração). */
const PESOS_DA_SEMANA = [1, 2, 3, 2, 1, 2, 1]

const dia = (data: Date) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`

const arredondar = (v: number) => Math.round(v * 100) / 100

// Esconde o miolo do CNPJ: só os 2 primeiros e os 2 últimos dígitos aparecem.
const mascararCnpj = (cnpj: string) =>
  cnpj.replace(/^(\d{2})\.\d{3}\.\d{3}\/\d{4}-(\d{2})$/, '$1.***.***/****-$2')

function linhaDaConta(conta: DemoAccount, hoje: string): ContaConsolidada {
  const lancamentos = lerLancamentos(conta.id)
  const efetivadosHoje = lancamentos.filter(
    (l) => l.status === 'efetivado' && diaLocal(l.data) === hoje,
  )
  const futuros = lancamentos.filter((l) => l.status === 'futuro')
  return {
    id: conta.id,
    razaoSocial: conta.razaoSocial,
    cnpjMascarado: mascararCnpj(conta.cnpj),
    agencia: conta.agencia,
    conta: conta.conta,
    saldo: saldoAtual(conta.id),
    entradasDia: arredondar(
      efetivadosHoje.filter((l) => l.valor > 0).reduce((s, l) => s + l.valor, 0),
    ),
    saidasDia: arredondar(
      efetivadosHoje.filter((l) => l.valor < 0).reduce((s, l) => s - l.valor, 0),
    ),
    agendado: arredondar(futuros.reduce((s, l) => s + Math.abs(l.valor), 0)),
    agendadas: futuros.length,
  }
}

/**
 * Previsão dos próximos 7 dias, somando as contas: saídas vêm dos lançamentos futuros (Pix
 * agendados) e dos boletos a vencer (DDA); entradas, das cobranças a vencer, que a demonstração
 * espalha pelos 7 dias com pesos fixos.
 */
function proximosDias(contas: DemoAccount[], agora: Date): DiaPrevisto[] {
  const datas = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i + 1)
    return dia(d)
  })
  const previsto = new Map(datas.map((d) => [d, { entradas: 0, saidas: 0 }]))
  const pesoTotal = PESOS_DA_SEMANA.reduce((a, b) => a + b, 0)
  for (const conta of contas) {
    for (const l of lerLancamentos(conta.id)) {
      if (l.status !== 'futuro') continue
      const alvo = previsto.get(l.data.slice(0, 10))
      if (!alvo) continue
      if (l.valor < 0) alvo.saidas += -l.valor
      else alvo.entradas += l.valor
    }
    const dados = dadosDaConta(conta)
    for (const boleto of dados.dda.aVencer) {
      const [d, m, a] = boleto.vencimento.split('/')
      const alvo = previsto.get(`${a}-${m}-${d}`)
      if (alvo) alvo.saidas += boleto.valor
    }
    const aVencer = dados.cobranca?.periodos['7'].aVencer ?? 0
    datas.forEach((d, i) => {
      previsto.get(d)!.entradas += (aVencer * PESOS_DA_SEMANA[i]) / pesoTotal
    })
  }
  return datas.map((data) => {
    const { entradas, saidas } = previsto.get(data)!
    return { data, entradas: arredondar(entradas), saidas: arredondar(saidas) }
  })
}

export const multicontasSimulado: MulticontasServico = {
  consolidado: (entrada) =>
    executarSimulado(dominio, usuarioSchema, consolidadoSchema, entrada, ({ usuario }) => {
      exigirUsuario(usuario)
      const agora = new Date()
      const hoje = dia(agora)
      const contas = demoUser.contas.map((c) => linhaDaConta(c, hoje))
      const consolidado: Consolidado = {
        saldoTotal: arredondar(contas.reduce((s, c) => s + c.saldo, 0)),
        quantidadeContas: contas.length,
        totalAgendado: arredondar(contas.reduce((s, c) => s + c.agendado, 0)),
        quantidadeAgendada: contas.reduce((s, c) => s + c.agendadas, 0),
        contas,
        proximosDias: proximosDias(demoUser.contas, agora),
      }
      return consolidado
    }),
}
