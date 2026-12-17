import {
  BANCO_PROPRIO,
  confirmarTransferenciaSchema,
  resultadoTransferenciaSchema,
} from '@ib/contratos/transferencias'
import { transferenciaCoreSchema } from '@ib/contratos/core-contas'
import { z } from 'zod'
import type { ClienteCore } from './clienteCore.ts'
import { autorizar, obterConta } from './sessoes.ts'
import { emReais } from './extrato.ts'
import { indisponivel, invalida, validar } from './erros.ts'

export function centavos(valor: number) {
  const inteiro = Math.round(valor * 100)
  if (!Number.isSafeInteger(inteiro) || inteiro / 100 !== valor) throw invalida()
  return inteiro
}

const digitos = (texto: string) => texto.replace(/\D/g, '')

export async function transferir(
  core: ClienteCore,
  contas: string[],
  conta: string,
  corpo: unknown,
) {
  const dados = validar(z.record(z.string(), z.unknown()), corpo)
  if (dados.conta !== undefined && dados.conta !== conta) throw invalida()
  const pedido = validar(confirmarTransferenciaSchema, { ...dados, conta })
  if (pedido.canal !== 'TEF' || pedido.agendada) return undefined

  const { destino, destinoContaId, valor, finalidade, id } = pedido
  if (destinoContaId) autorizar(contas, destinoContaId)
  const candidatas = destinoContaId ? [destinoContaId] : contas
  const opcoes = await Promise.all(candidatas.map((id) => obterConta(core, id)))
  const alvo = opcoes.find(
    (item) =>
      item.agencia === destino.agencia &&
      item.conta.replace('-', '') === destino.conta.replace('-', ''),
  )
  if (
    !alvo ||
    destino.banco !== BANCO_PROPRIO ||
    digitos(alvo.cnpj) !== digitos(destino.documento) ||
    destino.tipoConta !== 'corrente'
  )
    throw invalida()

  const entrada = validar(transferenciaCoreSchema, {
    origem: conta,
    destino: alvo.id,
    valorCentavos: centavos(valor),
    descricao: finalidade,
    idempotencia: id,
  })
  const comprovante = await core.transferir(entrada)
  // O comprovante identifica a operação. O lançamento tem seu próprio id.
  const itens = await core.lancamentos(conta, {})
  const debito = itens.find(
    (item) =>
      item.origem?.modulo === 'transferencias' &&
      item.origem.id === comprovante.id &&
      item.valor === -entrada.valorCentavos,
  )
  if (!debito) throw indisponivel()
  return resultadoTransferenciaSchema.parse({ tipo: 'registrada', lancamento: emReais(debito) })
}
