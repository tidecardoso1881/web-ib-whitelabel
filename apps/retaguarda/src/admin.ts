import { boletoCoreSchema } from '@ib/contratos/core-boletos'
import { contaCoreSchema, type AjusteCore } from '@ib/contratos/core-contas'

export function centavos(valor: string) {
  const partes = /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(valor.trim())
  if (!partes) return 0
  const total = Number(partes[1].replaceAll('.', '') + (partes[2] ?? '').padEnd(2, '0'))
  return Number.isSafeInteger(total) ? total : 0
}

export async function listarContas(signal?: AbortSignal) {
  const resposta = await fetch('/core/admin/contas', { signal })
  if (!resposta.ok) throw new Error('Falha ao consultar contas.')
  return contaCoreSchema.array().parse(await resposta.json())
}

export async function listarBoletos(signal: AbortSignal) {
  const [resposta, contas] = await Promise.all([
    fetch('/core/admin/boletos?status=aberto', { signal }),
    listarContas(signal),
  ])
  if (!resposta.ok) throw new Error('Falha ao consultar boletos.')
  const boletos = boletoCoreSchema.array().parse(await resposta.json())
  return boletos.map((b) => ({
    ...b,
    numero: contas.find((c) => c.id === b.conta)?.numero ?? b.conta,
  }))
}
export type BoletoListado = Awaited<ReturnType<typeof listarBoletos>>[number]

export async function compensar(id: string) {
  const resposta = await fetch('/core/admin/boletos/' + encodeURIComponent(id) + '/compensar', {
    method: 'POST',
  })
  if (resposta.status === 409) return 'Este boleto foi cancelado. Atualize a lista.'
  if (!resposta.ok) throw new Error('Falha ao compensar boleto.')
  const boleto = boletoCoreSchema.parse(await resposta.json())
  if (boleto.id !== id || boleto.status !== 'compensado')
    throw new Error('Compensação não confirmada.')
}

export async function aplicar(acao: AjusteCore | 'restaurar') {
  const restaurar = acao === 'restaurar'
  const resposta = await fetch(restaurar ? '/core/admin/semente' : '/core/admin/ajustes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(restaurar ? {} : acao),
  })
  if (resposta.ok) return
  const dados: unknown = await resposta.json()
  if (dados && typeof dados === 'object' && 'erro' in dados && dados.erro === 'saldo_insuficiente')
    return 'Saldo insuficiente para este débito. Informe um valor menor.'
  return 'Não foi possível concluir a operação. Confira os dados.'
}
