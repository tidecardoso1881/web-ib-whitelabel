import { dadosDaConta, type DadosConta } from './conta'
import { criarLojaConta, type ContaId } from './lojaConta'
import { findAccount } from './usuarios'

export type Limites = DadosConta['limites']
export type TipoLimite = keyof Limites['tipos']
export type TipoOperacaoComLimite = TipoLimite | 'Boleto' | 'Convênio' | 'Cartão'
export type PessoaLimite = 'pj' | 'pf'

export const ALCADA_DEMO = 50_000
export const excedeAlcada = (valor: number) => Math.abs(valor) > ALCADA_DEMO

const loja = criarLojaConta('limites', (conta) => dadosDaConta(conta).limites)
export const lerLimites = (conta: ContaId) => loja.ler(conta)
export const useLimites = (conta: ContaId) => loja.useDados(conta)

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
  const limites = lerLimites(conta)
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
  return novo
}
