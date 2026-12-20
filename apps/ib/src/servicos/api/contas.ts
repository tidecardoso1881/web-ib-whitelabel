import { chooseAccount } from '@/demo/session'
import { contaBancariaSchema, listaContasSchema, type ContasServico } from '@ib/contratos/contas'
import { saldoSchema } from '@ib/contratos/lancamentos'
import { ErroServico } from '../http'
import { contasSimulado } from '../simulado/contas'
import { chamar } from './bff'

// A semente do core e a sessão da demo compartilham estes identificadores.
const contasCore = new Map([
  ['atlas', 'atlas'],
  ['nova-rota', 'nova-rota'],
  ['atelie-verde', 'atelie-verde'],
])

export function idCore(conta: string) {
  const id = contasCore.get(conta)
  if (!id) throw new ErroServico('nao-encontrado', 'Conta não encontrada.')
  return id
}

export function rotaConta(conta: string) {
  return '/contas/' + idCore(conta)
}

export const contasApi: ContasServico = {
  listar: (entrada) => chamar('/contas', listaContasSchema, () => contasSimulado.listar(entrada)),
  async obter(entrada) {
    return chamar(rotaConta(entrada.conta), contaBancariaSchema, () =>
      contasSimulado.obter(entrada),
    )
  },
  async trocar(entrada) {
    // A seleção fica na sessão local. Confirme o acesso antes de gravá-la.
    const conta = await contasApi.obter(entrada)
    chooseAccount(conta.id)
    return conta
  },
  async saldo(entrada) {
    return chamar(rotaConta(entrada.conta) + '/saldo', saldoSchema, () =>
      contasSimulado.saldo(entrada),
    )
  },
}
