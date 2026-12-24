import type { BoletoCoreV1 } from '@ib/contratos/core-fundacao'
import { ErroCore } from '../../erro.ts'
import type { ManipuladorCobranca, PedidoCobranca, TabelaDeRotas } from '../roteador.ts'
import type { CobrancaDoParceiro } from '../repositorio.ts'
import {
  fotografar,
  listar,
  paraBoletoCore,
  resumir,
  type FiltrosLista,
  type HistoricoItem,
  type Relogio,
} from './carteira.ts'

// Frente E da cobrança: carteira de boletos (COB-E2) sobre o valor a pagar (COB-E1). Só leitura:
// não grava nada, não toca saldo, não deixa trilha. A conta já foi conferida pelo roteador (D1).

/** Histórico do boleto, do mais antigo para o mais novo, pela escrita/leitura da porta. */
async function historicoDe(
  cobranca: CobrancaDoParceiro,
  parceiro: string,
  boleto: string,
): Promise<HistoricoItem[]> {
  if (cobranca.armazenamento === 'arquivo' && cobranca.escritaEmArquivo)
    return cobranca.escritaEmArquivo.ler((estado) =>
      estado.cobranca.eventos
        .filter((item) => item.boleto === boleto && item.parceiro === parceiro)
        .toSorted((a, b) => a.seq - b.seq)
        .map((item) => ({ descricao: item.descricao, data: item.quando })),
    )
  if (!cobranca.escritaEmPostgres) return []
  return cobranca.escritaEmPostgres.ler(async (cliente) => {
    const achou = await cliente.query<{ descricao: string; quando: Date }>(
      `SELECT descricao, quando FROM core.boleto_evento
        WHERE boleto_id = $1 AND parceiro_id = $2 ORDER BY seq`,
      [boleto, parceiro],
    )
    return achou.rows.map((linha) => ({
      descricao: linha.descricao,
      data: linha.quando.toISOString(),
    }))
  })
}

/** O relógio é o do repositório (`pedido.cobranca.agora`); o parâmetro só serve a testes. */
export function criarRotas(relogioFixo?: Relogio): TabelaDeRotas {
  const relogio = (pedido: PedidoCobranca): Relogio =>
    relogioFixo ?? (() => pedido.cobranca.agora())
  const conta = (pedido: PedidoCobranca) => pedido.parametros.conta!

  const listarBoletos: ManipuladorCobranca = async (pedido) => {
    const foto = await fotografar(pedido.cobranca, conta(pedido), relogio(pedido))
    return { status: 200, corpo: listar(foto, (pedido.filtros ?? {}) as FiltrosLista) }
  }

  const obterBoleto: ManipuladorCobranca = async (pedido) => {
    // Boleto de outra conta, de outro parceiro ou inventado: a mesma resposta (D1).
    const achado = await pedido.cobranca.boleto(conta(pedido), pedido.parametros.id!)
    if (!achado) throw new ErroCore('boleto_inexistente')
    const foto = await fotografar(pedido.cobranca, conta(pedido), relogio(pedido))
    const historico = await historicoDe(pedido.cobranca, pedido.parceiro, achado.id)
    const corpo: BoletoCoreV1 = { ...paraBoletoCore(achado, foto), historico }
    return { status: 200, corpo }
  }

  const resumo: ManipuladorCobranca = async (pedido) => {
    const filtros = pedido.filtros as {
      periodo: '7' | '15' | '30' | 'total'
      cedenteId?: string
    }
    const foto = await fotografar(pedido.cobranca, conta(pedido), relogio(pedido))
    return { status: 200, corpo: resumir(foto, filtros.periodo, filtros.cedenteId) }
  }

  return {
    'cobranca.boletos.listar': listarBoletos,
    'cobranca.boletos.obter': obterBoleto,
    'cobranca.resumo': resumo,
  }
}

export const rotas = criarRotas()
