import { readSession } from '@/demo/session'
import { servicos as locais, ErroServico } from '@/servicos/index'
import { saldoSchema } from '@ib/contratos/lancamentos'
import { contaBancariaSchema, listaContasSchema } from '@ib/contratos/contas'
export * from '@/servicos/index'

async function buscar(caminho: string) {
  const resposta = await fetch('/api/contas' + caminho, {
    headers: { 'x-sessao': readSession()?.userId ?? '' },
    signal: AbortSignal.timeout(8000),
  })
  if (!resposta.ok) throw new ErroServico('indisponivel', 'Não foi possível consultar a conta.')
  return resposta.json()
}

const saldo: typeof locais.contas.saldo = async ({ conta }) =>
  saldoSchema.parse(await buscar('/' + encodeURIComponent(conta) + '/saldo'))
export const servicos: typeof locais = {
  ...locais,
  contas: {
    ...locais.contas,
    saldo,
    listar: async () => listaContasSchema.parse(await buscar('')),
    obter: async ({ conta }) =>
      contaBancariaSchema.parse(await buscar('/' + encodeURIComponent(conta))),
  },
  lancamentos: { ...locais.lancamentos, saldo },
}
