import { listaContasSchema, type ContaBancaria } from '@ib/contratos/contas'
import {
  BANCO_PROPRIO,
  confirmarTransferenciaSchema,
  resultadoTransferenciaSchema,
} from '@ib/contratos/transferencias'
import { modoDemo } from './cliente'
import { demo } from './demo'
async function requisitar(caminho: string, corpo?: unknown) {
  const url = process.env.EXPO_PUBLIC_BFF_URL
  if (!url) throw new Error('BFF indisponível.')
  const resposta = await fetch(url.replace(/\/$/, '') + '/contas' + caminho, {
    method: corpo ? 'POST' : 'GET',
    headers: { 'X-Sessao': 'usuario-demo', 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  })
  if (!resposta.ok) throw new Error('Não foi possível concluir a operação.')
  return resposta.json()
}
export async function listarContas() {
  if (modoDemo) return demo().listarContas()
  return listaContasSchema.parse(await requisitar('')).itens
}
export async function transferir(
  conta: string,
  alvo: ContaBancaria,
  valor: number,
  data: string,
  id: string,
) {
  const pedido = confirmarTransferenciaSchema.parse({
    conta,
    id,
    data,
    valor,
    canal: 'TEF',
    agendada: false,
    finalidade: 'Transferência entre contas',
    destinoContaId: alvo.id,
    destino: {
      nome: alvo.razaoSocial,
      documento: alvo.cnpj,
      agencia: alvo.agencia,
      conta: alvo.conta,
      banco: BANCO_PROPRIO,
      tipoConta: 'corrente',
    },
  })
  if (modoDemo) return demo().transferir(pedido)
  return resultadoTransferenciaSchema.parse(
    await requisitar('/' + encodeURIComponent(conta) + '/transferencias', pedido),
  )
}
/**
 * Envia um Pix no modo demonstração: debita o saldo em memória e grava o lançamento no extrato.
 * Fora dele devolve `undefined` e o Pix segue simulado, sem mexer no saldo.
 */
export async function enviarPix(
  conta: string,
  nome: string,
  valor: number,
  data: string,
  id: string,
) {
  return modoDemo ? demo().enviarPix(conta, nome, valor, data, id) : undefined
}
