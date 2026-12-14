import { saldoAtual } from '@/demo/lancamentos'
import { chooseAccount, readSession } from '@/demo/session'
import { demoUser, type DemoAccount } from '@/demo/usuarios'
import { contaSchema } from '@ib/contratos/comum'
import {
  contaBancariaSchema,
  listaContasSchema,
  listarContasSchema,
  type ContasServico,
} from '@ib/contratos/contas'
import { saldoSchema } from '@ib/contratos/lancamentos'
import { ErroServico } from '../http'
import { executarSimulado } from './comum'

function contasDaSessao() {
  if (readSession()?.userId !== demoUser.id) {
    throw new ErroServico('nao-autorizado', 'Entre no banco para acessar suas contas.')
  }
  return demoUser.contas
}

function obterConta(id: string) {
  const conta = contasDaSessao().find((item) => item.id === id)
  if (!conta) throw new ErroServico('nao-encontrado', 'Conta não encontrada.')
  return conta
}

function comSaldo(conta: DemoAccount) {
  return { ...conta, saldo: saldoAtual(conta.id) }
}

export const contasSimulado: ContasServico = {
  listar: (entrada = {}) =>
    executarSimulado('contas', listarContasSchema, listaContasSchema, entrada, () => ({
      itens: contasDaSessao().map(comSaldo),
    })),
  obter: (entrada) =>
    executarSimulado('contas', contaSchema, contaBancariaSchema, entrada, ({ conta }) =>
      comSaldo(obterConta(conta)),
    ),
  trocar: (entrada) =>
    executarSimulado('contas', contaSchema, contaBancariaSchema, entrada, ({ conta }) => {
      const selecionada = comSaldo(obterConta(conta))
      chooseAccount(selecionada.id)
      return selecionada
    }),
  saldo: (entrada) =>
    executarSimulado('contas', contaSchema, saldoSchema, entrada, ({ conta }) => ({
      saldo: saldoAtual(obterConta(conta).id),
    })),
}
