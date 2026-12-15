import { lerLancamentos } from '@/demo/lancamentos'
import { dadosDaConta } from '@/demo/conta'
import { valorDisponivelDevolucao } from '@/demo/pix'
import { contaSchema } from '@ib/contratos/comum'
import { widgetsHomeSchema, type HomeServico } from '@ib/contratos/pix'
import { executarSimulado, exigirConta } from './comum'

export const homeSimulado: HomeServico = {
  widgets: (entrada) =>
    executarSimulado('home', contaSchema, widgetsHomeSchema, entrada, ({ conta }) => {
      const dados = dadosDaConta(exigirConta(conta))
      const devolviveis = lerLancamentos(conta)
        .filter(
          (m) => m.canal === 'Pix' && m.valor > 0 && valorDisponivelDevolucao(conta, m.id) > 0,
        )
        .map((m) => m.id)
      return { ...dados, devolviveis }
    }),
}
