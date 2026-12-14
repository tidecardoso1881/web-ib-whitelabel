import { contaSchema } from '@ib/contratos/comum'
import { tarifasContaSchema, type TarifasConta, type TarifasServico } from '@ib/contratos/tarifas'
import { executarSimulado, exigirConta } from './comum'

const dominio = 'tarifas'

const tarifas: TarifasConta = {
  pacote: {
    nome: 'Pacote Empresa Essencial',
    mensalidade: 42,
    inclui: [
      'Conta digital e extrato sem limite de consultas',
      '5 TEDs por mês',
      '10 boletos emitidos por mês',
      'Pix ilimitado para pessoa jurídica até o limite da conta',
      '1 cartão empresarial físico',
    ],
  },
  avulsas: [
    { id: 'ted', servico: 'TED', valor: 8.5, gratuitas: 5 },
    { id: 'boleto-emitido', servico: 'Boleto emitido', valor: 2.9, gratuitas: 10 },
    { id: 'boleto-pago', servico: 'Boleto pago (recebido)', valor: 1.8, gratuitas: 20 },
    { id: 'pix-pj', servico: 'Pix pessoa jurídica', valor: 0.45, gratuitas: 200 },
    { id: 'saque', servico: 'Saque', valor: 6.9, gratuitas: 2 },
    { id: 'segunda-via-cartao', servico: 'Segunda via de cartão', valor: 25, gratuitas: 0 },
  ],
}

export const tarifasSimulado: TarifasServico = {
  obter: (entrada) =>
    executarSimulado(dominio, contaSchema, tarifasContaSchema, entrada, ({ conta }) => {
      exigirConta(conta)
      return tarifas
    }),
}
