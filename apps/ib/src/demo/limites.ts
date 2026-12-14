import { dadosDaConta, type DadosConta } from './conta'
import { criarLojaConta, type ContaId } from './lojaConta'
import { findAccount } from './usuarios'
import { registros } from './lancamentosRegistros'
import { lerEnviosPix } from './pix'

export type Limites = DadosConta['limites']
export type TipoLimite = keyof Limites['tipos']
export type TipoOperacaoComLimite = TipoLimite | 'Boleto' | 'Convênio' | 'Cartão'
export type PessoaLimite = 'pj' | 'pf'

export const ALCADA_DEMO = 50_000
export const excedeAlcada = (valor: number) => Math.abs(valor) > ALCADA_DEMO

const loja = criarLojaConta('limites', (conta) => dadosDaConta(conta).limites)
export const lerLimitesConfigurados = loja.ler

function descontarEnviosPix(conta: string, limites: Limites) {
  const valores = new Map(lerEnviosPix(conta).map(({ id, valor }) => [id, valor]))
  for (const item of registros.ler(conta) ?? []) {
    if (item.canal === 'Pix' && item.status === 'efetivado' && item.valor < 0) {
      valores.set(item.id, -item.valor)
    }
  }
  const pix = limites.tipos.Pix
  const enviado = [...valores.values()].reduce((soma, valor) => soma + Math.round(valor * 100), 0)
  const disponivel = Math.max(0, Math.round(pix.pj.disponivel * 100) - enviado) / 100
  return {
    ...limites,
    tipos: { ...limites.tipos, Pix: { ...pix, pj: { ...pix.pj, disponivel } } },
  }
}

export function lerLimites(conta: ContaId): Limites | null {
  const limites = loja.ler(conta)
  return conta && limites ? descontarEnviosPix(conta, limites) : null
}

function tipoDoLimite(tipo: TipoOperacaoComLimite): TipoLimite {
  if (tipo === 'Cartão') return 'Compras'
  if (tipo === 'Boleto' || tipo === 'Convênio') return 'Pagamentos'
  return tipo
}

export function cabeNoLimite(
  conta: string,
  tipo: TipoOperacaoComLimite,
  valor: number,
  pessoa: PessoaLimite = 'pj',
) {
  const limite = lerLimites(conta)?.tipos[tipoDoLimite(tipo)][pessoa]
  return !!limite && Number.isFinite(valor) && Math.abs(valor) <= limite.disponivel
}

export function ajustarLimite(
  conta: string,
  tipo: TipoOperacaoComLimite,
  total: number,
  pessoa: PessoaLimite = 'pj',
) {
  const limites = loja.ler(conta)
  const account = findAccount(conta)
  if (!limites || !account || !Number.isFinite(total) || total < 0) return null
  const chave = tipoDoLimite(tipo)
  const tipoAtual = limites.tipos[chave]
  const inicial = dadosDaConta(account).limites.tipos[chave][pessoa]
  const ajustado = Math.round(total * 100) / 100
  const novo = {
    total: ajustado,
    disponivel: Math.max(
      0,
      Math.round((ajustado - inicial.total + inicial.disponivel) * 100) / 100,
    ),
    cadastrados: Math.min(ajustado, inicial.cadastrados),
    naoCadastrados: Math.min(ajustado, inicial.naoCadastrados),
  }
  loja.gravar(conta, {
    ...limites,
    tipos: { ...limites.tipos, [chave]: { ...tipoAtual, [pessoa]: novo } },
  })
  return lerLimites(conta)?.tipos[chave][pessoa] ?? null
}
