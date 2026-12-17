import { z } from 'zod'
import {
  contaCoreSchema,
  lancamentoCoreSchema,
  comprovanteCoreSchema,
  type ContaCore,
  type LancamentoCore,
  type ComprovanteCore,
  type TransferenciaCore,
  type PeriodoCore,
} from '@ib/contratos/core-contas'
import { indisponivel, traduzirErro } from './erros.ts'

export interface ClienteCore {
  conta(id: string): Promise<ContaCore>
  lancamentos(id: string, periodo: PeriodoCore): Promise<LancamentoCore[]>
  transferir(entrada: TransferenciaCore): Promise<ComprovanteCore>
}

export function clienteHttp(base: string): ClienteCore {
  async function chamar(rota: string, entrada?: TransferenciaCore) {
    const resposta = await fetch(base.replace(/\/$/, '') + '/core' + rota, {
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
      ...(entrada && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entrada),
      }),
    })
    const dados: unknown = await resposta.json()
    if (!resposta.ok) throw traduzirErro(z.object({ erro: z.string() }).safeParse(dados).data?.erro)
    return dados
  }
  return {
    async conta(id) {
      const conta = contaCoreSchema.parse(await chamar('/contas/' + encodeURIComponent(id)))
      if (conta.id !== id) throw indisponivel()
      return conta
    },
    async lancamentos(id, periodo) {
      const parametros = new URLSearchParams()
      if (periodo.de) parametros.set('de', periodo.de)
      if (periodo.ate) parametros.set('ate', periodo.ate)
      const itens = lancamentoCoreSchema
        .array()
        .parse(await chamar('/contas/' + encodeURIComponent(id) + '/lancamentos?' + parametros))
      if (itens.some((item) => item.conta !== id)) throw indisponivel()
      return itens
    },
    async transferir(entrada) {
      return comprovanteCoreSchema.parse(await chamar('/transferencias', entrada))
    },
  }
}
