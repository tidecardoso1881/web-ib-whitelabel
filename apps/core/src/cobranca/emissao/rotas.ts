import { ErroCore } from '../../erro.ts'
import type { ManipuladorCobranca, RespostaCobranca } from '../roteador.ts'
import { emitirEmArquivo } from './emitir-arquivo.ts'
import { emitirEmPostgres } from './emitir-postgres.ts'
import type { EmitirBoletosCore } from './tipos.ts'

// Frente D · emissão (COB-D2). O servidor já validou o corpo pelo contrato e exigiu a
// `Idempotency-Key`; o roteador já conferiu produto, Master e conta (D1).

const emitir: ManipuladorCobranca = async (pedido): Promise<RespostaCobranca> => {
  const entrada = pedido.entrada as EmitirBoletosCore
  const { cobranca, contexto, parceiro } = pedido
  // A chave é a do cabeçalho. `solicitacaoId`, se vier no corpo, tem de ser igual a ela (QA-CC03-9).
  if (entrada.solicitacaoId !== undefined && entrada.solicitacaoId !== contexto.chave)
    throw new ErroCore('entrada_invalida', [
      { campo: 'solicitacaoId', problema: 'diferente do cabeçalho' },
    ])
  const conta = pedido.parametros.conta
  if (!conta) throw new Error('A rota de emissão chegou sem `{conta}`.')

  const resultado =
    cobranca.armazenamento === 'postgres'
      ? await emitirEmPostgres(cobranca.escritaEmPostgres!, parceiro, conta, entrada, contexto)
      : await emitirEmArquivo(cobranca.escritaEmArquivo!, parceiro, conta, entrada, contexto)
  return { status: resultado.status, corpo: resultado.corpo, repetida: resultado.repetida }
}

export const rotas = { 'cobranca.boletos.emitir': emitir } as const
