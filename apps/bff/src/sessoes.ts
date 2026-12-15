import { contaBancariaSchema } from '@ib/contratos/contas'
import type { ClienteCore } from './clienteCore.ts'
import { ErroBff } from './erros.ts'

// A sessão de demonstração do IB identifica o usuário por userId.
const cadastro = new Map([
  ['atlas', { cnpj: '11.222.333/0001-81', categoria: 'Conta PJ Empresarial' }],
  ['nova-rota', { cnpj: '44.555.666/0001-81', categoria: 'Conta PJ Premium' }],
  ['atelie-verde', { cnpj: '77.888.999/0001-81', categoria: 'Conta PJ Essencial' }],
])
const sessoes = new Map([
  ['usuario-demo', [...cadastro.keys()]],
  ['usuario-atlas', ['atlas']],
])

export function contasDaSessao(id: string | string[] | undefined) {
  const contas = typeof id === 'string' && sessoes.get(id)
  if (!contas) throw new ErroBff(401, 'nao-autorizado', 'Inicie uma sessão.')
  return contas
}

export function autorizar(contas: string[], id: string) {
  if (!contas.includes(id))
    throw new ErroBff(403, 'nao-autorizado', 'Acesso à conta não permitido.')
}

export async function obterConta(core: ClienteCore, id: string) {
  const { agencia, numero, titular, saldo } = await core.conta(id)
  return contaBancariaSchema.parse({
    id,
    agencia,
    conta: numero,
    razaoSocial: titular,
    saldo: saldo / 100,
    ...cadastro.get(id),
  })
}
