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

export interface ContextoCore {
  ator: string
  canal: 'web' | 'app'
}

export interface OpcoesCore {
  token?: string
  parceiro?: string
  prefixo?: string
}

export interface ClienteCore {
  /** Devolve um cliente que envia o ator e o canal da sessão em cada chamada. */
  comContexto?(contexto: ContextoCore): ClienteCore
  conta(id: string): Promise<ContaCore>
  lancamentos(id: string, periodo: PeriodoCore): Promise<LancamentoCore[]>
  transferir(entrada: TransferenciaCore): Promise<ComprovanteCore>
}

export function clienteHttp(
  base: string,
  opcoes: OpcoesCore = {},
  contexto?: ContextoCore,
): ClienteCore {
  // Variável de ambiente vazia vale como ausente. `demo` é o parceiro da demonstração do core.
  const token = opcoes.token || undefined
  const parceiro = opcoes.parceiro || 'demo'
  const prefixo = opcoes.prefixo || '/core'
  async function chamar(rota: string, entrada?: TransferenciaCore) {
    const cabecalhos: Record<string, string> = { 'X-Parceiro': parceiro }
    if (token) cabecalhos.Authorization = 'Bearer ' + token
    if (contexto) {
      cabecalhos['X-Ator'] = contexto.ator
      cabecalhos['X-Canal'] = contexto.canal
    }
    if (entrada) {
      cabecalhos['Content-Type'] = 'application/json'
      // A mesma chave vai em toda nova tentativa do mesmo pedido.
      if (entrada.idempotencia) cabecalhos['Idempotency-Key'] = entrada.idempotencia
    }
    const resposta = await fetch(base.replace(/\/$/, '') + prefixo + rota, {
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
      headers: cabecalhos,
      ...(entrada && { method: 'POST', body: JSON.stringify(entrada) }),
    })
    const dados: unknown = await resposta.json()
    if (!resposta.ok) throw traduzirErro(z.object({ erro: z.string() }).safeParse(dados).data?.erro)
    return dados
  }
  return {
    comContexto: (novo) => clienteHttp(base, { token, parceiro, prefixo }, novo),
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
