import { readSession } from '@/demo/session'
import { servicos as locais, ErroServico } from '@/servicos/index'
import { saldoSchema } from '@ib/contratos/lancamentos'
import { contaBancariaSchema, listaContasSchema } from '@ib/contratos/contas'
import { brandSchema } from '@ib/tema'
export * from '@/servicos/index'

async function buscar(caminho: string) {
  const resposta = await fetch('/api/contas' + caminho, {
    headers: { 'x-sessao': readSession()?.userId ?? '' },
    signal: AbortSignal.timeout(8000),
  })
  if (!resposta.ok) throw new ErroServico('indisponivel', 'Não foi possível consultar a conta.')
  return resposta.json()
}

// No modo simulado o IB lê a marca do navegador. Na demo ela vem do CMS local (porta 5402), como em produção.
async function obterMarca(id: string) {
  const resposta = await fetch('/api/cms/marcas/' + encodeURIComponent(id), {
    signal: AbortSignal.timeout(8000),
  })
  if (resposta.status === 404) return null
  if (!resposta.ok) throw new ErroServico('indisponivel', 'Não foi possível carregar a marca.')
  const dados = (await resposta.json()) as { id?: string; marca?: unknown }
  const marca = brandSchema.safeParse(dados.marca)
  return dados.id === id && marca.success ? marca.data : null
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
  marcas: { obter: obterMarca },
}
